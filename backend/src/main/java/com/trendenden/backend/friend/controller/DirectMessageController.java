package com.trendenden.backend.friend.controller;

import com.trendenden.backend.chat.dto.ChatError;
import com.trendenden.backend.common.exception.ApiException;
import com.trendenden.backend.friend.dto.SendDirectMessageRequest;
import com.trendenden.backend.friend.service.DirectMessageService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.handler.annotation.support.MethodArgumentNotValidException;
import org.springframework.messaging.simp.annotation.SendToUser;
import org.springframework.stereotype.Controller;

@Controller
public class DirectMessageController {

    private static final Logger log = LoggerFactory.getLogger(DirectMessageController.class);
    private final DirectMessageService directMessageService;

    public DirectMessageController(DirectMessageService directMessageService) {
        this.directMessageService = directMessageService;
    }

    @MessageMapping("/dm.send")
    public void send(@Valid @Payload SendDirectMessageRequest request, Principal principal) {
        directMessageService.send(UUID.fromString(principal.getName()), request);
    }

    // FRIEND_NOT_FOUND
    @MessageExceptionHandler(ApiException.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleApi(ApiException e) {
        return new ChatError(e.getCode(), e.getMessage());
    }

    @MessageExceptionHandler(MethodArgumentNotValidException.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleInvalid(MethodArgumentNotValidException e) {
        return new ChatError("VALIDATION_FAILED", "recipientId is required and content must be 1-2000 characters");
    }

    @MessageExceptionHandler(Exception.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleOther(Exception e) {
        log.error("dm.send failed", e);
        return new ChatError("INTERNAL_ERROR", "An unexpected error occurred.");
    }
}