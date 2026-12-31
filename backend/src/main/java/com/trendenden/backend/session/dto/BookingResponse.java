package com.trendenden.backend.session.dto;

import com.trendenden.backend.session.entity.AvailabilitySlot;
import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.BookingStatus;
import com.trendenden.backend.session.entity.Lesson;
import com.trendenden.backend.session.entity.LessonCategory;
import com.trendenden.backend.user.entity.User;

import java.time.Instant;
import java.util.UUID;

/** Booking details sent to the frontend. */
public record BookingResponse(
		UUID id,
		BookingStatus status,
		UUID lessonId,
		String lessonTitle,
		LessonCategory category,
		boolean videoCall,
		UUID teacherId,
		String teacherName,
		String teacherAvatarUrl,
		UUID learnerId,
		String learnerName,
		String learnerAvatarUrl,
		Instant startsAt,
		Instant endsAt,
		Instant createdAt,
		Instant completedAt,
		Instant cancelledAt) {

	/** Converts a booking. Call inside a transaction. */
	public static BookingResponse from(Booking booking) {
		Lesson lesson = booking.getLesson();
		User teacher = lesson.getTeacher();
		User learner = booking.getLearner();
		AvailabilitySlot slot = booking.getSlot();
		return new BookingResponse(
				booking.getId(),
				booking.getStatus(),
				lesson.getId(),
				lesson.getTitle(),
				lesson.getCategory(),
				lesson.hasVideoCall(),
				teacher.getId(),
				teacher.getDisplayName(),
				teacher.getAvatarUrl(),
				learner.getId(),
				learner.getDisplayName(),
				learner.getAvatarUrl(),
				slot.getStartsAt(),
				slot.getEndsAt(),
				booking.getCreatedAt(),
				booking.getCompletedAt(),
				booking.getCancelledAt());
	}
}
