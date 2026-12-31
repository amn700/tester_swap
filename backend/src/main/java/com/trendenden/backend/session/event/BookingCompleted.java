package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Booking;

import java.util.UUID;

/** A session is done. Notify the learner. */
public record BookingCompleted(UUID bookingId, UUID lessonId, UUID teacherId, UUID learnerId)
		implements BookingEvent {

	public static BookingCompleted of(Booking b) {
		return new BookingCompleted(b.getId(), b.getLesson().getId(), b.getLesson().getTeacher().getId(),
				b.getLearner().getId());
	}
}
