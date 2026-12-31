package com.trendenden.backend.realtime.canvas;

import com.trendenden.backend.chat.dto.ChatError;
import com.trendenden.backend.common.exception.ApiException;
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
public class CanvasController {

    private static final Logger log = LoggerFactory.getLogger(CanvasController.class);
    private final CanvasService canvasService;

    public CanvasController(CanvasService canvasService) {
        this.canvasService = canvasService;
    }

    @MessageMapping("/canvas.draw")
    public void draw(@Valid @Payload CanvasStroke stroke, Principal principal) {
        canvasService.draw(UUID.fromString(principal.getName()), stroke);
    }

    // errors go to the sender's tab only, same as the chat: BOOKING_NOT_FOUND, CHAT_CLOSED
    @MessageExceptionHandler(ApiException.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleApi(ApiException e) {
        return new ChatError(e.getCode(), e.getMessage());
    }

    @MessageExceptionHandler(MethodArgumentNotValidException.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleInvalid(MethodArgumentNotValidException e) {
        return new ChatError("VALIDATION_FAILED", "bookingId is required and data must be 1-20000 characters");
    }

    @MessageExceptionHandler(Exception.class)
    @SendToUser(value = "/queue/errors", broadcast = false)
    public ChatError handleOther(Exception e) {
        log.error("canvas.draw failed", e);
        return new ChatError("INTERNAL_ERROR", "An unexpected error occurred.");
    }
}