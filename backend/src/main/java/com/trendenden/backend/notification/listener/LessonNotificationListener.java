package com.trendenden.backend.notification.listener;

import com.trendenden.backend.notification.service.NotificationService;
import com.trendenden.backend.session.event.LessonCreated;
import com.trendenden.backend.session.event.LessonDeleted;
import com.trendenden.backend.session.event.LessonPaused;
import com.trendenden.backend.session.event.LessonUpdated;
import com.trendenden.backend.session.event.SlotAdded;
import com.trendenden.backend.session.event.SlotDeleted;
import com.trendenden.backend.session.event.SlotMoved;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import tools.jackson.databind.ObjectMapper;

// Turns Retahri's lesson and slot events into notifications.
// Same rules as BookingNotificationListener: after the commit, in our own transaction.
@Component
public class LessonNotificationListener {

    private final NotificationService notificationService;
    private final ObjectMapper objectMapper;

    public LessonNotificationListener(NotificationService notificationService, ObjectMapper objectMapper) {
        this.notificationService = notificationService;
        this.objectMapper = objectMapper;
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(LessonCreated e) {
        notificationService.create(e.teacherId(), "LESSON_CREATED", lesson(e.lessonId(), e.title()));
    }

    // change = EDITED or PUBLISHED: the frontend can say "your lesson is now live"
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(LessonUpdated e) {
        String payload = json(Map.of("lessonId", e.lessonId(), "title", e.title(), "change", e.change()));
        notificationService.create(e.teacherId(), "LESSON_UPDATED", payload);
    }

    // The teacher, and every learner with a booking still to come on this lesson.
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(LessonPaused e) {
        String payload = lesson(e.lessonId(), e.title());
        notificationService.create(e.teacherId(), "LESSON_PAUSED", payload);
        for (UUID learner : e.learnerIds()) {
            notificationService.create(learner, "LESSON_PAUSED", payload);
        }
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(LessonDeleted e) {
        notificationService.create(e.teacherId(), "LESSON_DELETED", lesson(e.lessonId(), e.title()));
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(SlotAdded e) {
        notificationService.create(e.teacherId(), "SLOT_ADDED",
                json(Map.of("slotId", e.slotId(), "startsAt", e.startsAt(), "endsAt", e.endsAt())));
    }

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(SlotDeleted e) {
        notificationService.create(e.teacherId(), "SLOT_DELETED",
                json(Map.of("slotId", e.slotId(), "startsAt", e.startsAt(), "endsAt", e.endsAt())));
    }

    // A move gives the slot a new id: send both times so the frontend can say "from ... to ...".
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void on(SlotMoved e) {
        notificationService.create(e.teacherId(), "SLOT_MOVED", json(Map.of(
                "slotId", e.slotId(), "startsAt", e.startsAt(), "endsAt", e.endsAt(),
                "previousSlotId", e.previousSlotId(),
                "previousStartsAt", e.previousStartsAt(), "previousEndsAt", e.previousEndsAt())));
    }
    
    private String lesson(UUID lessonId, String title) {
        return json(Map.of("lessonId", lessonId, "title", title));
    }

    // ObjectMapper and not "\"" + title + "\"": a title with a " in it would break the JSON.
    private String json(Map<String, Object> fields) {
        return objectMapper.writeValueAsString(fields);
    }
}