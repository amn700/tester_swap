package com.trendenden.backend.friend.service;

import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.friend.dto.DirectMessageResponse;
import com.trendenden.backend.friend.dto.SendDirectMessageRequest;
import com.trendenden.backend.friend.dto.UnreadCountResponse;
import com.trendenden.backend.friend.entity.DirectMessage;
import com.trendenden.backend.friend.repository.DirectMessageRepository;
import com.trendenden.backend.friend.repository.FriendshipRepository;
import java.util.UUID;
import java.util.List;
import java.util.Map;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Service;

// Chat between friends: saved for good (unlike the session chat), only between friends.
@Service
public class DirectMessageService {

    private static final int MAX_PAGE_SIZE = 50;

    private final DirectMessageRepository messages;
    private final FriendshipRepository friendships;
    private final SimpMessagingTemplate messaging;

    public DirectMessageService(DirectMessageRepository messages, FriendshipRepository friendships,
                                SimpMessagingTemplate messaging) {
        this.messages = messages;
        this.friendships = friendships;
        this.messaging = messaging;
    }

    public DirectMessageResponse send(UUID senderId, SendDirectMessageRequest request) {
        requireFriends(senderId, request.recipientId());
        DirectMessage saved = messages.save(new DirectMessage(senderId, request.recipientId(), request.content()));
        DirectMessageResponse response = DirectMessageResponse.from(saved);
        // both: the recipient sees it, and every open tab of the sender too
        messaging.convertAndSendToUser(request.recipientId().toString(), "/queue/dm", response);
        messaging.convertAndSendToUser(senderId.toString(), "/queue/dm", response);
        return response;
    }

    public Page<DirectMessageResponse> history(UUID me, UUID friendId, int page, int size) {
        requireFriends(me, friendId);
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        return messages.findConversation(me, friendId, PageRequest.of(safePage, safeSize))
                .map(DirectMessageResponse::from);
    }

    // Same answer for "not friends" and "no such user": nobody can probe who exists.
    private void requireFriends(UUID a, UUID b) {
        friendships.findPair(a, b)
                .filter(f -> !f.isPending())
                .orElseThrow(() -> new NotFoundException("FRIEND_NOT_FOUND", "This user is not your friend"));
    }

        // Unread messages by friend, for the dots when the page opens (works after being offline).
    public List<UnreadCountResponse> unread(UUID me) {
        return messages.countUnreadBySender(me);
    }

    // I opened the conversation with friendId: everything they sent me is read now.
    // No friendship check: it only touches messages sent to me, so a former friend's dot clears too.
    @Transactional
    public void markRead(UUID me, UUID friendId) {
        int changed = messages.markRead(me, friendId, Instant.now());
        if (changed > 0) {
            messaging.convertAndSendToUser(me.toString(), "/queue/dm-read", Map.of("userId", friendId));
        }
    }
}