package com.trendenden.backend.chat.controller;

import com.trendenden.backend.chat.dto.MessageResponse;
import com.trendenden.backend.chat.service.ChatService;
import com.trendenden.backend.common.security.CurrentUser;
import java.util.UUID;
import org.springframework.data.web.PagedModel;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

// REST side of the chat: the messages already sent in a room.
// ChatController is STOMP (@Controller), this one is HTTP (@RestController): kept apart.
@RestController
public class ChatHistoryController {

    private final ChatService chatService;
    private final CurrentUser currentUser;

    public ChatHistoryController(ChatService chatService, CurrentUser currentUser) {
        this.chatService = chatService;
        this.currentUser = currentUser;
    }

    @GetMapping("/api/bookings/{bookingId}/messages")
    public PagedModel<MessageResponse> history(@PathVariable UUID bookingId,
                                               @RequestParam(defaultValue = "0") int page,
                                               @RequestParam(defaultValue = "20") int size) {
        return new PagedModel<>(chatService.history(currentUser.currentUserId(), bookingId, page, size));
    }
}