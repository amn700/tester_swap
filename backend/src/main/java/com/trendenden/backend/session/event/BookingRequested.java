package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Booking;

import java.util.UUID;

/** A learner requested a booking. Notify the teacher. */
public record BookingRequested(UUID bookingId, UUID lessonId, UUID teacherId, UUID learnerId)
		implements BookingEvent {

	public static BookingRequested of(Booking b) {
		return new BookingRequested(b.getId(), b.getLesson().getId(), b.getLesson().getTeacher().getId(),
				b.getLearner().getId());
	}
}
