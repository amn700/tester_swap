package com.trendenden.backend.session.dto;

/** Request to rate a session. */
public record ReviewRequest(
		Integer stars, // null if missing
		String comment) { // optional
}
