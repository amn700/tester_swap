package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Booking;

import java.util.UUID;

/** The teacher accepted. Notify the learner. */
public record BookingConfirmed(UUID bookingId, UUID lessonId, UUID teacherId, UUID learnerId)
		implements BookingEvent {

	public static BookingConfirmed of(Booking b) {
		return new BookingConfirmed(b.getId(), b.getLesson().getId(), b.getLesson().getTeacher().getId(),
				b.getLearner().getId());
	}
}
