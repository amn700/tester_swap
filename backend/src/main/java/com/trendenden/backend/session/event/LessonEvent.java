package com.trendenden.backend.session.event;

import java.util.UUID;

/** Base type of all lesson events. Listen after commit. */
public sealed interface LessonEvent permits LessonCreated, LessonUpdated, LessonPaused, LessonDeleted {

	UUID lessonId();

	UUID teacherId();

	String title();
}
