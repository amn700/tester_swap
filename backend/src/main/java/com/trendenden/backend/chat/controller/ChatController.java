package com.trendenden.backend.chat.controller;

import com.trendenden.backend.chat.dto.SendMessageRequest;
import com.trendenden.backend.chat.service.ChatService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.UUID;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.stereotype.Controller;

import com.trendenden.backend.chat.dto.ChatError;
import com.trendenden.backend.common.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.handler.annotation.MessageExceptionHandler;
import org.springframework.messaging.handler.annotation.support.MethodArgumentNotValidException;
import org.springframework.messaging.simp.annotation.SendToUser;

@Controller
public class ChatController{
    private final ChatService chatService;
    private static final Logger log = LoggerFactory.getLogger(ChatController.class);
    
    public ChatController(ChatService chatService){
        this.chatService = chatService;
    }

    @MessageMapping("/chat.send")
    public void send(@Valid @Payload SendMessageRequest request, Principal principal){
        UUID senderId = UUID.fromString(principal.getName());
        chatService.send(senderId, request);
    }

     //errors: BOOKING_NOT_FOUND, CHAT_CLOSED
    @MessageExceptionHandler(ApiException.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleApi(ApiException e){
        return new ChatError(e.getCode(), e.getMessage());
    }

    // @Valid failed: empty or too long message
    @MessageExceptionHandler(MethodArgumentNotValidException.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleInvalid(MethodArgumentNotValidException e){
        return new ChatError("VALIDATION_FAILED", "bookingId is required and content must be 1-2000 characters");
    }

    // anything else: details go to the log, not to the user
    @MessageExceptionHandler(Exception.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleOther(Exception e){
        log.error("chat.send failed", e);
        return new ChatError("INTERNAL_ERROR", "An unexpected error occurred.");
    }
}