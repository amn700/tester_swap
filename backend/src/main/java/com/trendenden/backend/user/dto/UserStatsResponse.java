package com.trendenden.backend.user.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** The admin overview tiles plus the registrations chart. */
public record UserStatsResponse(
		long total,
		long active,
		long suspended,
		long createdInWindow,
		int windowDays,
		List<DailyRegistrations> registrationsPerDay,
		Instant generatedAt
) {

	/** Days with no registrations are present with {@code count = 0}. */
	public record DailyRegistrations(LocalDate day, long count) {
	}
}
