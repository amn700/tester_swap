package com.trendenden.backend.session.entity;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

/** A free time range in a teacher's calendar. */
@Entity
@Table(name = "availability_slots")
public class AvailabilitySlot {

	public static final Duration MIN_LENGTH = Duration.ofMinutes(15); // allowed slot length
	public static final Duration MAX_LENGTH = Duration.ofHours(4);

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // the slot's teacher
	@JoinColumn(name = "teacher_id", nullable = false)
	private User teacher;

	@Column(name = "starts_at", nullable = false)
	private Instant startsAt; // UTC time

	@Column(name = "ends_at", nullable = false)
	private Instant endsAt;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	protected AvailabilitySlot() {
	}

	/** Creates a free slot. */
	public AvailabilitySlot(User teacher, Instant startsAt, Instant endsAt) {
		this.teacher = teacher;
		if (startsAt == null || endsAt == null) {
			throw new BadRequestException("SLOT_TIMES_REQUIRED", "Pick a start and an end time.");
		}
		if (!startsAt.isAfter(Instant.now())) { // must be in the future
			throw new BadRequestException("SLOT_IN_PAST", "A slot must start in the future.");
		}
		Duration length = Duration.between(startsAt, endsAt); // negative if end is before start
		if (length.compareTo(MIN_LENGTH) < 0 || length.compareTo(MAX_LENGTH) > 0) {
			throw new BadRequestException("SLOT_LENGTH", "A slot must last between 15 minutes and 4 hours.");
		}
		this.startsAt = startsAt;
		this.endsAt = endsAt;
	}

	/** Does this slot overlap the given range? Touching ends are fine. */
	public boolean overlaps(Instant start, Instant end) {
		return start.isBefore(endsAt) && end.isAfter(startsAt);
	}

	/** Has the slot started? */
	public boolean hasStarted() {
		return !Instant.now().isBefore(startsAt);
	}

	/** Shortens the slot when its session ends early. */
	void endEarly(Instant at) {
		Instant end = at.truncatedTo(ChronoUnit.MINUTES); // drop the seconds
		if (end.isBefore(at)) {
			end = end.plus(1, ChronoUnit.MINUTES); // round up to the next minute
		}
		Instant shortest = startsAt.plus(MIN_LENGTH);
		if (end.isBefore(shortest)) {
			end = shortest; // keep the minimum length
		}
		if (end.isBefore(endsAt)) {
			endsAt = end;
		}
	}

	/** Is this user the slot's teacher? */
	public boolean belongsTo(UUID userId) {
		return teacher.getId().equals(userId);
	}

	public UUID getId() {
		return id;
	}

	public User getTeacher() {
		return teacher;
	}

	public Instant getStartsAt() {
		return startsAt;
	}

	public Instant getEndsAt() {
		return endsAt;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
