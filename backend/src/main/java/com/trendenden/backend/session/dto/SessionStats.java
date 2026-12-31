package com.trendenden.backend.session.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Session statistics for the admin page. */
public record SessionStats(
		long total, // all bookings
		long requested,
		long confirmed,
		long completed,
		long cancelled,
		long liveNow, // happening now
		long upcoming, // not started yet
		int windowDays,
		List<Day> perDay, // one entry per day, oldest first
		Instant generatedAt) {

	/** Counts for one day. */
	public record Day(LocalDate day, long booked, long completed, long cancelled) {
	}
}
