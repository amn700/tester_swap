package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Booking;

import java.util.UUID;

/** A booking was cancelled. Notify the other participant. */
public record BookingCancelled(UUID bookingId, UUID lessonId, UUID teacherId, UUID learnerId, UUID cancelledBy)
		implements BookingEvent {

	public static BookingCancelled of(Booking b, UUID cancelledBy) {
		return new BookingCancelled(b.getId(), b.getLesson().getId(), b.getLesson().getTeacher().getId(),
				b.getLearner().getId(), cancelledBy);
	}
}
