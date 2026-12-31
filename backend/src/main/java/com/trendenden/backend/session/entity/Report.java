package com.trendenden.backend.session.entity;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

/** A report from one booking participant about the other. */
@Entity
@Table(name = "reports")
public class Report {

	public static final int TEXT_MAX = 1000; // max text length

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // reported session
	@JoinColumn(name = "booking_id", nullable = false)
	private Booking booking;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // who writes it
	@JoinColumn(name = "reporter_id", nullable = false)
	private User reporter;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // who it is about
	@JoinColumn(name = "reported_id", nullable = false)
	private User reported;

	@Column(nullable = false, length = TEXT_MAX)
	private String text;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	protected Report() {
	}

	public Report(Booking booking, User reporter, String text) {
		this.booking = booking;
		this.reporter = reporter;
		this.text = cleanText(text);
		// The other participant
		this.reported = booking.isLearner(reporter.getId())
				? booking.getLesson().getTeacher()
				: booking.getLearner();
	}

	// Trims the text and checks its length
	private static String cleanText(String text) {
		if (text == null || text.isBlank()) {
			throw new BadRequestException("REPORT_TEXT_REQUIRED", "Tell us what happened.");
		}
		String trimmed = text.trim();
		if (trimmed.length() > TEXT_MAX) {
			throw new BadRequestException("REPORT_TEXT_LENGTH", "Keep the report under 1000 characters.");
		}
		return trimmed;
	}

	public UUID getId() {
		return id;
	}

	public Booking getBooking() {
		return booking;
	}

	public User getReporter() {
		return reporter;
	}

	public User getReported() {
		return reported;
	}

	public String getText() {
		return text;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
