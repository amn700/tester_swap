package com.trendenden.backend.friend.controller;

import com.trendenden.backend.common.security.CurrentUser;
import com.trendenden.backend.friend.dto.FriendRequestResponse;
import com.trendenden.backend.friend.dto.FriendResponse;
import com.trendenden.backend.friend.dto.SendFriendRequest;
import com.trendenden.backend.friend.dto.UnreadCountResponse;
import com.trendenden.backend.friend.dto.DirectMessageResponse;
import com.trendenden.backend.friend.service.FriendService;
import com.trendenden.backend.friend.service.DirectMessageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.data.web.PagedModel;
import org.springframework.web.bind.annotation.RequestParam;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/friends")
public class FriendController {

    private final FriendService friendService;
    private final DirectMessageService directMessageService;
    private final CurrentUser currentUser;

    public FriendController(FriendService friendService, DirectMessageService directMessageService,
                            CurrentUser currentUser) {
        this.friendService = friendService;
        this.directMessageService = directMessageService;
        this.currentUser = currentUser;
    }

    @GetMapping
    public List<FriendResponse> friends() {
        return friendService.friends(currentUser.currentUserId());
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<Void> removeFriend(@PathVariable UUID userId) {
        friendService.removeFriend(currentUser.currentUserId(), userId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/requests")
    public ResponseEntity<FriendRequestResponse> send(@Valid @RequestBody SendFriendRequest body) {
        FriendRequestResponse created = friendService.send(currentUser.currentUserId(), body.userId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/requests/incoming")
    public List<FriendRequestResponse> incoming() {
        return friendService.incoming(currentUser.currentUserId());
    }

    @GetMapping("/requests/outgoing")
    public List<FriendRequestResponse> outgoing() {
        return friendService.outgoing(currentUser.currentUserId());
    }

    @PostMapping("/requests/{requestId}/accept")
    public ResponseEntity<Void> accept(@PathVariable UUID requestId) {
        friendService.accept(currentUser.currentUserId(), requestId);
        return ResponseEntity.noContent().build();
    }

    // Decline (if I received it) or cancel (if I sent it).
    @DeleteMapping("/requests/{requestId}")
    public ResponseEntity<Void> deleteRequest(@PathVariable UUID requestId) {
        friendService.deleteRequest(currentUser.currentUserId(), requestId);
        return ResponseEntity.noContent().build();
    }

    // Chat history with a friend, newest first.
    @GetMapping("/{userId}/messages")
    public PagedModel<DirectMessageResponse> messages(@PathVariable UUID userId,
                                                      @RequestParam(defaultValue = "0") int page,
                                                      @RequestParam(defaultValue = "20") int size){
        return new PagedModel<>(directMessageService.history(currentUser.currentUserId(), userId, page, size));
    }
        // Unread messages by friend: [{ userId, count }]. Friends with nothing unread are left out.
    @GetMapping("/unread")
    public List<UnreadCountResponse> unread() {
        return directMessageService.unread(currentUser.currentUserId());
    }

    // Call it when the conversation opens (and when a message arrives while it is open).
    @PostMapping("/{userId}/messages/read")
    public ResponseEntity<Void> markRead(@PathVariable UUID userId) {
        directMessageService.markRead(currentUser.currentUserId(), userId);
        return ResponseEntity.noContent().build();
    }
}