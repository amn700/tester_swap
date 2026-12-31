package com.trendenden.backend.chat.service;

import com.trendenden.backend.chat.dto.MessageResponse;
import com.trendenden.backend.chat.dto.SendMessageRequest;
import com.trendenden.backend.chat.repository.MessageRepository;
import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.common.exception.NotFoundException;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import com.trendenden.backend.chat.entity.Message;
import org.springframework.stereotype.Service;
import java.util.UUID;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;


@Service
public class ChatService {
    private static final int MAX_PAGE_SIZE = 50;
    private final MessageRepository messageRepository;
    private final BookingLookup bookingLookup;
    private final SimpMessagingTemplate messaging;

    public ChatService(MessageRepository messageRepository, BookingLookup bookingLookup, SimpMessagingTemplate messaging){
        this.messageRepository = messageRepository;
        this.bookingLookup = bookingLookup;
        this.messaging = messaging;
    }

    public MessageResponse send(UUID senderId, SendMessageRequest request){
        ChatBooking booking = requireParticipant(senderId, request.bookingId());

        Message saved = messageRepository.save(new Message(request.bookingId(), senderId, request.content()));

        MessageResponse response = MessageResponse.from(saved);
        UUID recipient = senderId.equals(booking.teacherId()) ? booking.learnerId() : booking.teacherId();
        messaging.convertAndSendToUser(recipient.toString(), "/queue/messages", response);
        messaging.convertAndSendToUser(senderId.toString(), "/queue/messages", response);

        return response;
    }

    public Page<MessageResponse> history(UUID userId, UUID bookingId, int page, int size){
        requireParticipant(userId, bookingId);
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        return messageRepository.findByBookingIdOrderByCreatedAtDesc(bookingId, PageRequest.of(safePage, safeSize))
                .map(MessageResponse::from);
    }

        public ChatBooking requireParticipant(UUID userId, UUID bookingId){
        ChatBooking booking = bookingLookup.find(bookingId)
        .orElseThrow(() -> new NotFoundException("BOOKING_NOT_FOUND", "Booking not found"));
        if (!userId.equals(booking.teacherId()) && !userId.equals(booking.learnerId())){
            // same answer as "does not exist", so nobody can probe which booking ids are real
            throw new NotFoundException("BOOKING_NOT_FOUND", "Booking not found");
        }
        if (!"CONFIRMED".equals(booking.status()) || Instant.now().isBefore(booking.startsAt())){
            throw new BadRequestException("CHAT_CLOSED", "Chat is only open during the session");        }
        return booking;
    }
}