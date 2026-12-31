package com.trendenden.backend.notification.service;

import com.trendenden.backend.notification.dto.NotificationResponse;
import com.trendenden.backend.notification.entity.Notification;
import com.trendenden.backend.notification.repository.NotificationRepository;
import java.util.UUID;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import com.trendenden.backend.common.exception.NotFoundException;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final SimpMessagingTemplate messaging;
    private static final int MAX_PAGE_SIZE = 50;

    public NotificationService(NotificationRepository notificationRepository,
                               SimpMessagingTemplate messaging) {
        this.notificationRepository = notificationRepository;
        this.messaging = messaging;
    }

    public NotificationResponse create(UUID userId, String type, String payload) {
        Notification saved = notificationRepository.save(new Notification(userId, type, payload));
        NotificationResponse response = NotificationResponse.from(saved);

        afterCommit(() ->
                messaging.convertAndSendToUser(userId.toString(), "/queue/notifications", response));
        return response;
    }

    // The browser may answer at once with "mark as read". Sent any earlier, that
    // request can arrive before the notification is saved and get a 404.
    private void afterCommit(Runnable send) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            send.run();
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                send.run();
            }
        });
    }

        public Page<NotificationResponse> list(UUID userId, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(userId, PageRequest.of(safePage, safeSize))
                .map(NotificationResponse::from);
    }

    public long unreadCount(UUID userId) {
        return notificationRepository.countByUserIdAndReadAtIsNull(userId);
    }

    public void markRead(UUID userId, UUID notificationId) {
        Notification n = notificationRepository.findById(notificationId)
                .filter(found -> userId.equals(found.getUserId()))
                .orElseThrow(() -> new NotFoundException("NOTIFICATION_NOT_FOUND", "Notification not found"));
        n.markRead();
        notificationRepository.save(n);
    }

    @Transactional
    public int markAllRead(UUID userId) {
        return notificationRepository.markAllRead(userId, Instant.now());
    }
}