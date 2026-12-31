package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.Review;

import java.util.UUID;

/** A participant left a review. Notify the reviewed user. */
public record BookingReviewed(UUID bookingId, UUID lessonId, UUID teacherId, UUID learnerId,
		UUID reviewId, UUID reviewerId, UUID revieweeId, int stars) implements BookingEvent {

	public static BookingReviewed of(Review r) {
		Booking b = r.getBooking();
		return new BookingReviewed(b.getId(), b.getLesson().getId(), b.getLesson().getTeacher().getId(),
				b.getLearner().getId(), r.getId(), r.getReviewer().getId(), r.getReviewee().getId(), r.getStars());
	}
}
