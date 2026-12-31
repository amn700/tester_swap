package com.trendenden.backend.session.dto;

import java.util.UUID;

/** A user's average rating, null if there are no reviews. */
public record RatingSummary(UUID userId, Double average, long count) {
}
