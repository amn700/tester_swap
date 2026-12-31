package com.trendenden.backend.matching.dto;

import com.trendenden.backend.session.entity.AvailabilitySlot;
import com.trendenden.backend.session.entity.Lesson;
import com.trendenden.backend.session.entity.LessonCategory;
import com.trendenden.backend.user.entity.User;

import java.time.Instant;
import java.util.UUID;

/** A lesson card on the Discover page. */
public record DiscoverCard(
		UUID lessonId,
		String title,
		String description,
		LessonCategory category,
		boolean videoCall,
		UUID teacherId,
		String teacherName,
		String teacherAvatarUrl,
		UUID nextSlotId,
		Instant nextSlotStartsAt,
		Instant nextSlotEndsAt,
		Double rating,
		long ratingCount) {

	/** Builds a card. {@code nextSlot} and {@code rating} can be null. */
	public static DiscoverCard of(Lesson lesson, AvailabilitySlot nextSlot, TeacherRating rating) {
		User teacher = lesson.getTeacher();
		return new DiscoverCard(
				lesson.getId(),
				lesson.getTitle(),
				lesson.getDescription(),
				lesson.getCategory(),
				lesson.hasVideoCall(),
				teacher.getId(),
				teacher.getDisplayName(),
				teacher.getAvatarUrl(),
				nextSlot == null ? null : nextSlot.getId(),
				nextSlot == null ? null : nextSlot.getStartsAt(),
				nextSlot == null ? null : nextSlot.getEndsAt(),
				rating == null ? null : rating.average(),
				rating == null ? 0 : rating.count());
	}
}
