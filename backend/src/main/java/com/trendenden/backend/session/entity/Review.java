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

/** A rating from one booking participant to the other. */
@Entity
@Table(name = "reviews")
public class Review {

	public static final int STARS_MIN = 1, STARS_MAX = 5;
	public static final int COMMENT_MAX = 500;

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "booking_id", nullable = false)
	private Booking booking;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // who writes it
	@JoinColumn(name = "reviewer_id", nullable = false)
	private User reviewer;

	@ManyToOne(fetch = FetchType.LAZY, optional = false) // who is rated
	@JoinColumn(name = "reviewee_id", nullable = false)
	private User reviewee;

	@Column(nullable = false)
	private int stars;

	@Column(length = COMMENT_MAX)
	private String comment; // optional

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	protected Review() {
	}

	public Review(Booking booking, User reviewer, Integer stars, String comment) {
		this.booking = booking;
		this.reviewer = reviewer;

		if (booking.getStatus() != BookingStatus.COMPLETED) { // only completed sessions
			throw new BadRequestException("BOOKING_NOT_COMPLETED", "You can only review a completed session.");
		}
		if (stars == null || stars < STARS_MIN || stars > STARS_MAX) { // missing or out of range
			throw new BadRequestException("REVIEW_STARS_RANGE", "Stars must be between 1 and 5.");
		}
		this.stars = stars;
		this.comment = cleanComment(comment);

		// The other participant
		this.reviewee = booking.isLearner(reviewer.getId())
				? booking.getLesson().getTeacher()
				: booking.getLearner();
	}

	// Trims the comment, empty becomes null
	private static String cleanComment(String comment) {
		if (comment == null || comment.isBlank()) {
			return null;
		}
		String trimmed = comment.trim();
		if (trimmed.length() > COMMENT_MAX) {
			throw new BadRequestException("REVIEW_COMMENT_LENGTH", "Keep the comment under 500 characters.");
		}
		return trimmed;
	}

	public UUID getId() {
		return id;
	}

	public Booking getBooking() {
		return booking;
	}

	public User getReviewer() {
		return reviewer;
	}

	public User getReviewee() {
		return reviewee;
	}

	public int getStars() {
		return stars;
	}

	public String getComment() {
		return comment;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

}
