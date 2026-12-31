package com.trendenden.backend.session.dto;

import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.Report;
import com.trendenden.backend.user.entity.User;

import java.time.Instant;
import java.util.UUID;

/** Report details for the admin list. */
public record ReportResponse(
		UUID id,
		String text,
		UUID reporterId,
		String reporterName,
		String reporterAvatarUrl,
		UUID reportedId,
		String reportedName,
		String reportedAvatarUrl,
		UUID bookingId,
		String lessonTitle,
		Instant sessionStartsAt,
		Instant createdAt) {

	/** Converts a report. Call inside a transaction. */
	public static ReportResponse from(Report report) {
		User reporter = report.getReporter();
		User reported = report.getReported();
		Booking booking = report.getBooking();
		return new ReportResponse(
				report.getId(),
				report.getText(),
				reporter.getId(),
				reporter.getDisplayName(),
				reporter.getAvatarUrl(),
				reported.getId(),
				reported.getDisplayName(),
				reported.getAvatarUrl(),
				booking.getId(),
				booking.getLesson().getTitle(),
				booking.getSlot().getStartsAt(),
				report.getCreatedAt());
	}
}
