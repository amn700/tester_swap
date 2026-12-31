package com.trendenden.backend.chat.listener;

import com.trendenden.backend.chat.repository.MessageRepository;
import com.trendenden.backend.session.event.BookingCancelled;
import com.trendenden.backend.session.event.BookingCompleted;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

// The chat only exists during the session: when the booking ends, its messages go.
@Component
public class ChatCleanupListener {

    private final MessageRepository messageRepository;

    public ChatCleanupListener(MessageRepository messageRepository) {
        this.messageRepository = messageRepository;
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(BookingCompleted e) {
        messageRepository.deleteByBookingId(e.bookingId());
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(BookingCancelled e) {
        messageRepository.deleteByBookingId(e.bookingId());
    }
}