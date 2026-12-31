package com.trendenden.backend.session.dto;

import com.trendenden.backend.session.entity.Review;
import com.trendenden.backend.user.entity.User;

import java.time.Instant;
import java.util.UUID;

/** Review details with its author. */
public record ReviewResponse(
		UUID id,
		UUID bookingId,
		UUID reviewerId,
		String reviewerName,
		String reviewerAvatarUrl,
		UUID revieweeId,
		int stars,
		String comment,
		Instant createdAt) {

	/** Converts a review. Call inside a transaction. */
	public static ReviewResponse from(Review review) {
		User reviewer = review.getReviewer();
		return new ReviewResponse(
				review.getId(),
				review.getBooking().getId(),
				reviewer.getId(),
				reviewer.getDisplayName(),
				reviewer.getAvatarUrl(),
				review.getReviewee().getId(),
				review.getStars(),
				review.getComment(),
				review.getCreatedAt());
	}
}
