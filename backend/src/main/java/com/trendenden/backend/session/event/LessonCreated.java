package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Lesson;

import java.util.UUID;

/** A lesson was created. Notify the teacher. */
public record LessonCreated(UUID lessonId, UUID teacherId, String title) implements LessonEvent {

	public static LessonCreated of(Lesson l) {
		return new LessonCreated(l.getId(), l.getTeacher().getId(), l.getTitle());
	}
}
