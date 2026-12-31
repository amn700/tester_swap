package com.trendenden.backend.matching.dto;

import com.trendenden.backend.session.entity.LessonCategory;

/** Search filters. A null filter is ignored. */
public record DiscoverQuery(String q, LessonCategory category, Boolean videoCall, boolean availableOnly,
		DiscoverSort sort) {
}
