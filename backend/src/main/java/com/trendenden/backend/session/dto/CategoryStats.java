package com.trendenden.backend.session.dto;

import com.trendenden.backend.session.entity.LessonCategory;

/** Statistics of one category. */
public record CategoryStats(
		LessonCategory category,
		long activeLessons, // published lessons
		long teachers, // teachers with a published lesson
		long bookings) { // bookings, cancelled excluded
}
