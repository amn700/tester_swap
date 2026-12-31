package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Booking;

import java.util.UUID;

/** A request expired without an answer. Notify the learner. */
public record BookingExpired(UUID bookingId, UUID lessonId, UUID teacherId, UUID learnerId)
		implements BookingEvent {

	public static BookingExpired of(Booking b) {
		return new BookingExpired(b.getId(), b.getLesson().getId(), b.getLesson().getTeacher().getId(),
				b.getLearner().getId());
	}
}
