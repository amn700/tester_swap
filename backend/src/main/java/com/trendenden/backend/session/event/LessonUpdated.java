package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Lesson;

import java.util.UUID;

/** A lesson was edited or published. Notify the teacher. */
public record LessonUpdated(UUID lessonId, UUID teacherId, String title, Change change) implements LessonEvent {

	public enum Change {
		EDITED, // details changed
		PUBLISHED // now visible
	}

	public static LessonUpdated of(Lesson l, Change change) {
		return new LessonUpdated(l.getId(), l.getTeacher().getId(), l.getTitle(), change);
	}
}
