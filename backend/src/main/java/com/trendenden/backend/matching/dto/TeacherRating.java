package com.trendenden.backend.matching.dto;

import java.util.UUID;

/** A teacher's average rating and review count. */
public record TeacherRating(UUID teacherId, Double average, long count) {
}
