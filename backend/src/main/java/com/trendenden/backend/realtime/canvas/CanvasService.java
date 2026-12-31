package com.trendenden.backend.realtime.canvas;

import com.trendenden.backend.chat.service.ChatBooking;
import com.trendenden.backend.chat.service.ChatService;
import java.util.UUID;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

// Shared whiteboard of the session room: live only, nothing is saved.
// Same rules as the chat (teacher or learner, CONFIRMED, started).
@Service
public class CanvasService {

    private final ChatService chatService;
    private final SimpMessagingTemplate messaging;

    public CanvasService(ChatService chatService, SimpMessagingTemplate messaging) {
        this.chatService = chatService;
        this.messaging = messaging;
    }

    public void draw(UUID senderId, CanvasStroke stroke) {
        ChatBooking booking = chatService.requireParticipant(senderId, stroke.bookingId());
        // only the other person: the sender already has the stroke on screen
        UUID other = senderId.equals(booking.teacherId()) ? booking.learnerId() : booking.teacherId();
        messaging.convertAndSendToUser(other.toString(), "/queue/canvas",
                new CanvasEvent(booking.id(), senderId, stroke.data()));
    }
}