package com.trendenden.backend.friend.service;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.NotFoundException;

import com.trendenden.backend.friend.repository.FriendshipRepository;
import com.trendenden.backend.friend.event.FriendRequested;
import com.trendenden.backend.friend.event.FriendAccepted;
import com.trendenden.backend.friend.dto.FriendRequestResponse;
import com.trendenden.backend.friend.dto.FriendResponse;

import com.trendenden.backend.friend.entity.FriendshipStatus;
import com.trendenden.backend.friend.entity.Friendship;

import com.trendenden.backend.realtime.AfterCommit;
import com.trendenden.backend.realtime.presence.PresenceService;
import com.trendenden.backend.user.repository.UserRepository;
import com.trendenden.backend.user.entity.User;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.socket.messaging.SessionConnectedEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.stereotype.Service;

import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.security.Principal;

@Service
public class FriendService {

    private final FriendshipRepository friendships;
    private final ApplicationEventPublisher events;
    private final UserRepository users;
    private final PresenceService presence;
    private final SimpMessagingTemplate messaging;

    public FriendService(FriendshipRepository friendships, UserRepository users,
                         ApplicationEventPublisher events, PresenceService presence,
                         SimpMessagingTemplate messaging) {
        this.friendships = friendships;
        this.users = users;
        this.events = events;
        this.presence = presence;
        this.messaging = messaging;
    }

    @Transactional
    public FriendRequestResponse send(UUID me, UUID targetId) {
        if (me.equals(targetId)) {
            throw new BadRequestException("SELF_REQUEST", "You can't add yourself as a friend");
        }
        User target = users.findById(targetId)
                .orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "User not found"));
        friendships.findPair(me, targetId).ifPresent(f -> {
            throw f.isPending()
                    ? new ConflictException("REQUEST_PENDING", "A friend request is already pending")
                    : new ConflictException("ALREADY_FRIENDS", "You are already friends");
        });
        Friendship saved;
        try {
            // flush now: if the same pair was saved at the same moment, the unique index refuses it here
            saved = friendships.saveAndFlush(new Friendship(me, targetId));
        } catch (DataIntegrityViolationException e) {
            throw new ConflictException("REQUEST_PENDING", "A friend request is already pending");
        }
        events.publishEvent(new FriendRequested(saved.getId(), me, targetId));
        return FriendRequestResponse.of(saved.getId(), target, saved.getCreatedAt());
    }

    // Only the addressee can accept.
    @Transactional
    public void accept(UUID me, UUID requestId) {
        Friendship f = friendships.findByIdForUpdate(requestId)
                .filter(Friendship::isPending)
                .filter(found -> found.getAddresseeId().equals(me))
                .orElseThrow(() -> new NotFoundException("REQUEST_NOT_FOUND", "Friend request not found"));
        f.accept();
        events.publishEvent(new FriendAccepted(f.getId(), f.getRequesterId(), f.getAddresseeId()));
    }

    // Addressee = decline, requester = cancel. Both delete the row.
    @Transactional
    public void deleteRequest(UUID me, UUID requestId) {
        Friendship f = friendships.findByIdForUpdate(requestId)
                .filter(Friendship::isPending)
                .filter(found -> found.getAddresseeId().equals(me) || found.getRequesterId().equals(me))
                .orElseThrow(() -> new NotFoundException("REQUEST_NOT_FOUND", "Friend request not found"));
        String type = f.getRequesterId().equals(me) ? "REQUEST_CANCELLED" : "REQUEST_DECLINED";
        pushFriends(f.otherUser(me), Map.of("type", type, "userId", me, "requestId", f.getId()));
        friendships.delete(f);
    }

    @Transactional
    public void removeFriend(UUID me, UUID friendId) {
        Friendship f = friendships.findPair(me, friendId)
                .filter(found -> !found.isPending())
                .orElseThrow(() -> new NotFoundException("FRIEND_NOT_FOUND", "This user is not your friend"));
        friendships.delete(f);
        pushFriends(friendId, Map.of("type", "REMOVED", "userId", me));
    }

    @Transactional(readOnly = true)
    public List<FriendResponse> friends(UUID me) {
        List<Friendship> rows = friendships.findByUserAndStatus(me, FriendshipStatus.ACCEPTED);
        Map<UUID, User> byId = usersById(rows.stream().map(f -> f.otherUser(me)).toList());
        return rows.stream()
                .map(f -> {
                    User friend = byId.get(f.otherUser(me));
                    return FriendResponse.from(friend, presence.isOnline(friend.getId()));
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<FriendRequestResponse> incoming(UUID me) {
        return toRequests(me, friendships.findByAddresseeIdAndStatusOrderByCreatedAtDesc(me, FriendshipStatus.PENDING));
    }

    @Transactional(readOnly = true)
    public List<FriendRequestResponse> outgoing(UUID me) {
        return toRequests(me, friendships.findByRequesterIdAndStatusOrderByCreatedAtDesc(me, FriendshipStatus.PENDING));
    }

    private List<FriendRequestResponse> toRequests(UUID me, List<Friendship> rows) {
        Map<UUID, User> byId = usersById(rows.stream().map(f -> f.otherUser(me)).toList());
        return rows.stream()
                .map(f -> FriendRequestResponse.of(f.getId(), byId.get(f.otherUser(me)), f.getCreatedAt()))
                .toList();
    }

    // One query for all the users of a list, instead of one per row.
    private Map<UUID, User> usersById(List<UUID> ids) {
        return users.findAllById(ids).stream().collect(Collectors.toMap(User::getId, Function.identity()));
    }

    // Tell my friends right away when I come online (first tab) or go offline (last tab).
    @EventListener
    public void onConnect(SessionConnectedEvent e) {
        broadcastPresence(e.getUser(), SimpMessageHeaderAccessor.getSessionId(e.getMessage().getHeaders()), true);
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent e) {
        broadcastPresence(e.getUser(), e.getSessionId(), false);
    }

    private void broadcastPresence(Principal user, String sessionId, boolean online) {
        if (user == null) return;
        UUID me = UUID.fromString(user.getName());
        if (presence.hasOtherSessions(me, sessionId)) return; // another tab: nothing changes
        for (Friendship f : friendships.findByUserAndStatus(me, FriendshipStatus.ACCEPTED)) {
            messaging.convertAndSendToUser(f.otherUser(me).toString(), "/queue/presence",
                    Map.of("userId", me, "online", online));
        }
    }

    // Live list changes for the other user (not saved, not a notification).
    // After the commit: on REMOVED the other user reloads the unread counts, and must not see the friendship.
    private void pushFriends(UUID to, Map<String, Object> body) {
        AfterCommit.run(() -> messaging.convertAndSendToUser(to.toString(), "/queue/friends", body));
    }
}
