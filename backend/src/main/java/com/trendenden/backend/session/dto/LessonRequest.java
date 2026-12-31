package com.trendenden.backend.session.dto;

import com.trendenden.backend.session.entity.LessonCategory;

/** Request to create or edit a lesson. */
public record LessonRequest(
		String title,
		LessonCategory category,
		String description,
		Boolean videoCall) { // optional

	/** Missing videoCall becomes false. */
	public LessonRequest {
		videoCall = videoCall != null && videoCall;
	}
}
