package com.trendenden.backend.notification.listener;

import com.trendenden.backend.friend.event.FriendAccepted;
import com.trendenden.backend.friend.event.FriendRequested;
import com.trendenden.backend.notification.service.NotificationService;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

// Same pattern as BookingNotificationListener: only after the friendship change is saved.
@Component
public class FriendNotificationListener {

    private final NotificationService notificationService;

    public FriendNotificationListener(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(FriendRequested e) {
        notificationService.create(e.addresseeId(), "FRIEND_REQUESTED", payload(e.requesterId(), e.requestId()));
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(FriendAccepted e) {
        notificationService.create(e.requesterId(), "FRIEND_ACCEPTED", payload(e.addresseeId(), e.requestId()));
    }

    // userId = who did it (sent the request / accepted it)
    private String payload(java.util.UUID userId, java.util.UUID requestId) {
        return "{\"userId\":\"" + userId + "\",\"requestId\":\"" + requestId + "\"}";
    }
}