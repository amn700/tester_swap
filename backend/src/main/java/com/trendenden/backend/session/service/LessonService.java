package com.trendenden.backend.session.service;

import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.session.dto.LessonRequest;
import com.trendenden.backend.session.dto.LessonResponse;
import com.trendenden.backend.session.entity.Lesson;
import com.trendenden.backend.session.event.LessonCreated;
import com.trendenden.backend.session.event.LessonDeleted;
import com.trendenden.backend.session.event.LessonEvent;
import com.trendenden.backend.session.event.LessonPaused;
import com.trendenden.backend.session.event.LessonUpdated;
import com.trendenden.backend.session.event.LessonUpdated.Change;
import com.trendenden.backend.session.repository.BookingRepository;
import com.trendenden.backend.session.repository.LessonRepository;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Manages lessons: create, edit, publish, pause, delete, list. */
@Service
@Transactional
public class LessonService {

	private final LessonRepository lessons;
	private final BookingRepository bookings;
	private final UserRepository users;
	private final ApplicationEventPublisher events; // sends events

	public LessonService(LessonRepository lessons, BookingRepository bookings, UserRepository users,
			ApplicationEventPublisher events) {
		this.lessons = lessons;
		this.bookings = bookings;
		this.users = users;
		this.events = events;
	}

	/** Creates a draft lesson. */
	public LessonResponse create(UUID actorId, LessonRequest request) {
		User teacher = users.findById(actorId)
				.orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "Your account no longer exists."));
		Lesson lesson = new Lesson(teacher, request.title(), request.category(),
				request.description(), request.videoCall()); // validates the fields
		Lesson saved = lessons.save(lesson);
		return written(saved, LessonCreated.of(saved));
	}

	/** Edits a lesson. */
	public LessonResponse update(UUID actorId, UUID lessonId, LessonRequest request) {
		Lesson lesson = loadOwned(actorId, lessonId);
		lesson.updateDetails(request.title(), request.category(), request.description(), request.videoCall());
		return written(lesson, LessonUpdated.of(lesson, Change.EDITED)); // Hibernate saves the change
	}

	/** Publishes a lesson. */
	public LessonResponse publish(UUID actorId, UUID lessonId) {
		Lesson lesson = loadOwned(actorId, lessonId);
		lesson.publish();
		return written(lesson, LessonUpdated.of(lesson, Change.PUBLISHED));
	}

	/** Hides a lesson and keeps its bookings. */
	public LessonResponse pause(UUID actorId, UUID lessonId) {
		Lesson lesson = loadOwned(actorId, lessonId);
		lesson.pause();
		List<UUID> waiting = bookings.findWaitingLearnerIds(lessonId, Instant.now()); // learners to notify
		return written(lesson, LessonPaused.of(lesson, waiting));
	}

	/** Deletes a lesson that was never booked. */
	public void delete(UUID actorId, UUID lessonId) {
		Lesson lesson = lessons.findByIdForUpdate(lessonId) // locked until commit
				.filter(l -> l.isTaughtBy(actorId))
				.orElseThrow(LessonService::lessonNotFound);
		if (bookings.existsByLessonId(lessonId)) {
			throw new ConflictException("LESSON_HAS_BOOKINGS", "This lesson has bookings. Pause it instead.");
		}
		LessonDeleted event = LessonDeleted.of(lesson); // created before the delete
		lessons.delete(lesson);
		events.publishEvent(event); // notify listeners
	}

	/** All my lessons, newest first. */
	@Transactional(readOnly = true)
	public List<LessonResponse> myLessons(UUID actorId) {
		return lessons.findByTeacherIdOrderByCreatedAtDesc(actorId).stream()
				.map(LessonResponse::from)
				.toList();
	}

	/** One lesson. Only its teacher sees it when not active. */
	@Transactional(readOnly = true)
	public LessonResponse get(UUID actorId, UUID lessonId) {
		Lesson lesson = load(lessonId);
		if (!lesson.isBookable() && !lesson.isTaughtBy(actorId)) {
			throw lessonNotFound();
		}
		return LessonResponse.from(lesson);
	}

	// Saves now, sends the event, returns the response
	private LessonResponse written(Lesson lesson, LessonEvent event) {
		lessons.flush();
		events.publishEvent(event);
		return LessonResponse.from(lesson);
	}

	private Lesson load(UUID lessonId) {
		return lessons.findById(lessonId).orElseThrow(LessonService::lessonNotFound);
	}

	// Finds my lesson, or throws a 404
	private Lesson loadOwned(UUID actorId, UUID lessonId) {
		Lesson lesson = load(lessonId);
		if (!lesson.isTaughtBy(actorId)) {
			throw lessonNotFound();
		}
		return lesson;
	}

	private static NotFoundException lessonNotFound() {
		return new NotFoundException("LESSON_NOT_FOUND", "This lesson doesn't exist.");
	}
}
