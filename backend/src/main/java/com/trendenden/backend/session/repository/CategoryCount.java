package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.LessonCategory;

/** A count for one category. */
public record CategoryCount(LessonCategory category, long count) {
}
