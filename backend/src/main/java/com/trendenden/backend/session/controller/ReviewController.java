package com.trendenden.backend.session.controller;

import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.session.dto.RatingSummary;
import com.trendenden.backend.session.dto.ReviewRequest;
import com.trendenden.backend.session.dto.ReviewResponse;
import com.trendenden.backend.session.service.ReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Review endpoints. */
@RestController
@Tag(name = "Reviews")
public class ReviewController {

	private final ReviewService reviews;

	public ReviewController(ReviewService reviews) {
		this.reviews = reviews;
	}

	@PostMapping("/api/bookings/{bookingId}/reviews")
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Rate the other side of a COMPLETED booking (once)")
	public ReviewResponse write(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID bookingId,
			@RequestBody ReviewRequest body) {
		return reviews.write(me.id(), bookingId, body);
	}

	@GetMapping("/api/bookings/{bookingId}/reviews")
	@Operation(summary = "The 0, 1 or 2 reviews of one of my bookings")
	public List<ReviewResponse> ofBooking(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID bookingId) {
		return reviews.forBooking(me.id(), bookingId);
	}

	@GetMapping("/api/users/{userId}/reviews")
	@Operation(summary = "Reviews a user received, newest first (public, paged)")
	public PagedModel<ReviewResponse> received(@PathVariable UUID userId,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		return new PagedModel<>(reviews.receivedBy(userId, page, size));
	}

	@GetMapping("/api/users/{userId}/rating")
	@Operation(summary = "A user's average stars and review count (public)")
	public RatingSummary rating(@PathVariable UUID userId) {
		return reviews.ratingOf(userId);
	}
}
