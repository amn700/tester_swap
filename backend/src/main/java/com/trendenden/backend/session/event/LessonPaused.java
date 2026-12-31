package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.Lesson;

import java.util.List;
import java.util.UUID;

/** A lesson was paused. Notify the teacher and waiting learners. */
public record LessonPaused(UUID lessonId, UUID teacherId, String title, List<UUID> learnerIds)
		implements LessonEvent {

	public LessonPaused {
		learnerIds = List.copyOf(learnerIds); // read-only copy
	}

	public static LessonPaused of(Lesson l, List<UUID> learnerIds) {
		return new LessonPaused(l.getId(), l.getTeacher().getId(), l.getTitle(), learnerIds);
	}
}
