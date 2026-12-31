package com.trendenden.backend.notification.listener;

import com.trendenden.backend.notification.service.NotificationService;
import com.trendenden.backend.session.event.BookingCancelled;
import com.trendenden.backend.session.event.BookingCompleted;
import com.trendenden.backend.session.event.BookingConfirmed;
import com.trendenden.backend.session.event.BookingEvent;
import com.trendenden.backend.session.event.BookingRequested;
import com.trendenden.backend.session.event.BookingReviewed;
import com.trendenden.backend.session.event.BookingExpired;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

// Turns Retahri's booking events into notifications.
// AFTER_COMMIT: only if the booking change was really saved.
// REQUIRES_NEW: the booking's transaction is finished, we need our own to save.
@Component
public class BookingNotificationListener {

    private final NotificationService notificationService;

    public BookingNotificationListener(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(BookingRequested e) {
        notificationService.create(e.teacherId(), "BOOKING_REQUESTED", payload(e));
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(BookingConfirmed e) {
        notificationService.create(e.learnerId(), "BOOKING_CONFIRMED", payload(e));
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(BookingCancelled e) {
        UUID other = e.cancelledBy().equals(e.teacherId()) ? e.learnerId() : e.teacherId();
        notificationService.create(other, "BOOKING_CANCELLED", payload(e));
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(BookingExpired e) {
        notificationService.create(e.learnerId(), "BOOKING_EXPIRED", payload(e));
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(BookingCompleted e) {
        notificationService.create(e.learnerId(), "BOOKING_COMPLETED", payload(e));
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(BookingReviewed e) {
        String payload = "{\"bookingId\":\"" + e.bookingId() + "\",\"stars\":" + e.stars() + "}";
        notificationService.create(e.revieweeId(), "BOOKING_REVIEWED", payload);
    }

    // {"bookingId":"...","lessonId":"..."}: enough for the frontend to open the right page
    private String payload(BookingEvent e) {
        return "{\"bookingId\":\"" + e.bookingId() + "\",\"lessonId\":\"" + e.lessonId() + "\"}";
    }
}