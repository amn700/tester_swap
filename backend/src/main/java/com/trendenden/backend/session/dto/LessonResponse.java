package com.trendenden.backend.session.dto;

import com.trendenden.backend.session.entity.Lesson;
import com.trendenden.backend.session.entity.LessonCategory;
import com.trendenden.backend.session.entity.LessonStatus;
import com.trendenden.backend.user.entity.User;

import java.time.Instant;
import java.util.UUID;

/** Lesson details sent to the frontend. */
public record LessonResponse(
		UUID id,
		UUID teacherId,
		String teacherName,
		String teacherAvatarUrl,
		String title,
		LessonCategory category,
		String description,
		boolean videoCall,
		LessonStatus status,
		Instant createdAt,
		Instant updatedAt) {

	/** Converts a lesson. Call inside a transaction. */
	public static LessonResponse from(Lesson lesson) {
		User teacher = lesson.getTeacher();
		return new LessonResponse(
				lesson.getId(),
				teacher.getId(),
				teacher.getDisplayName(),
				teacher.getAvatarUrl(),
				lesson.getTitle(),
				lesson.getCategory(),
				lesson.getDescription(),
				lesson.hasVideoCall(),
				lesson.getStatus(),
				lesson.getCreatedAt(),
				lesson.getUpdatedAt());
	}
}
