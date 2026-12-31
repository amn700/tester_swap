package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Lesson;

import java.util.UUID;

/** A lesson was deleted. Create this event before the delete. */
public record LessonDeleted(UUID lessonId, UUID teacherId, String title) implements LessonEvent {

	public static LessonDeleted of(Lesson l) {
		return new LessonDeleted(l.getId(), l.getTeacher().getId(), l.getTitle());
	}
}
