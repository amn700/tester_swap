package com.trendenden.backend.session.entity;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.common.exception.ForbiddenException;
import com.trendenden.backend.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/** A learner's booking of a lesson in a slot. Also the session room. */
@Entity
@Table(name = "bookings")
public class Booking {

	/** Delay before a finished session is completed automatically. */
	public static final Duration AUTO_COMPLETE_AFTER = Duration.ofHours(1);

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // when
	@JoinColumn(name = "slot_id", nullable = false)
	private AvailabilitySlot slot;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // what
	@JoinColumn(name = "lesson_id", nullable = false)
	private Lesson lesson;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // who books
	@JoinColumn(name = "learner_id", nullable = false)
	private User learner;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private BookingStatus status;

	@Column(name = "completed_at")
	private Instant completedAt; // set only when COMPLETED

	@Column(name = "cancelled_at")
	private Instant cancelledAt; // set only when CANCELLED

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	protected Booking() { // for Hibernate
	}

	/** Creates a booking request. */
	public Booking(AvailabilitySlot slot, Lesson lesson, User learner) {
		this.slot = slot;
		this.lesson = lesson;
		this.learner = learner;

		if (!lesson.isBookable()) { // draft or paused
			throw new BadRequestException("LESSON_NOT_BOOKABLE", "This lesson isn't open for booking.");
		}
		if (!slot.belongsTo(lesson.getTeacher().getId())) { // another teacher's slot
			throw new BadRequestException("SLOT_NOT_THIS_TEACHER", "This time slot isn't from this lesson's teacher.");
		}
		if (lesson.isTaughtBy(learner.getId())) {
			throw new BadRequestException("CANNOT_BOOK_OWN_LESSON", "You can't book your own lesson.");
		}
		if (slot.hasStarted()) {
			throw new BadRequestException("SLOT_STARTED", "This time slot has already started.");
		}
		this.status = BookingStatus.REQUESTED;
	}

	/** The teacher accepts: REQUESTED -> CONFIRMED. */
	public void confirm(UUID actorId) {
		if (!isTeacher(actorId)) {
			throw new ForbiddenException("ONLY_TEACHER_CAN_CONFIRM", "Only the teacher can confirm a booking.");
		}
		if (slot.hasStarted()) { // too late to accept
			throw new BadRequestException("SESSION_ALREADY_STARTED", "This session has already started.");
		}
		moveTo(BookingStatus.CONFIRMED);
	}

	/** The teacher marks it done: CONFIRMED -> COMPLETED. */
	public void complete(UUID actorId) {
		if (!isTeacher(actorId)) {
			throw new ForbiddenException("ONLY_TEACHER_CAN_COMPLETE", "Only the teacher can complete a session.");
		}
		if (!slot.hasStarted()) {
			throw new BadRequestException("SESSION_NOT_STARTED", "A session can't be completed before it starts.");
		}
		moveTo(BookingStatus.COMPLETED);
		completedAt = Instant.now(); // set together with the status
		slot.endEarly(completedAt); // free the remaining time
	}

	/** Cancels before the start and frees the slot. */
	public void cancel() {
		if (slot.hasStarted()) {
			throw new BadRequestException("SESSION_ALREADY_STARTED", "A session can't be cancelled once it has started.");
		}
		moveTo(BookingStatus.CANCELLED);
		cancelledAt = Instant.now();
	}

	/** Closes an unanswered request. Returns false if already handled. */
	public boolean expire() {
		if (status != BookingStatus.REQUESTED) {
			return false;
		}
		moveTo(BookingStatus.CANCELLED);
		cancelledAt = Instant.now();
		return true;
	}

	/** Completes a session the teacher didn't mark done. Returns false if already handled. */
	public boolean autoComplete() {
		if (status != BookingStatus.CONFIRMED) {
			return false;
		}
		moveTo(BookingStatus.COMPLETED);
		completedAt = Instant.now(); // set together with the status
		return true;
	}

	/** One side was suspended: cancels even a live session. Returns false if already closed. */
	public boolean cancelBySuspension() {
		if (!status.canMoveTo(BookingStatus.CANCELLED)) { // COMPLETED or CANCELLED
			return false;
		}
		moveTo(BookingStatus.CANCELLED);
		cancelledAt = Instant.now(); // set together with the status
		return true;
	}

	public boolean isTeacher(UUID userId) {
		return lesson.isTaughtBy(userId);
	}

	public boolean isLearner(UUID userId) {
		return learner.getId().equals(userId);
	}

	public boolean isParticipant(UUID userId) {
		return isTeacher(userId) || isLearner(userId);
	}

	// Changes the status, or throws a 400
	private void moveTo(BookingStatus next) {
		if (!status.canMoveTo(next)) {
			throw new BadRequestException("BOOKING_INVALID_TRANSITION",
					"A " + status + " booking can't become " + next + ".");
		}
		status = next;
	}

	public UUID getId() {
		return id;
	}

	public AvailabilitySlot getSlot() {
		return slot;
	}

	public Lesson getLesson() {
		return lesson;
	}

	public User getLearner() {
		return learner;
	}

	public BookingStatus getStatus() {
		return status;
	}

	public Instant getCompletedAt() {
		return completedAt;
	}

	public Instant getCancelledAt() {
		return cancelledAt;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

}
