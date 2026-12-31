package com.trendenden.backend.session.service;

import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.session.dto.RatingSummary;
import com.trendenden.backend.session.dto.ReviewRequest;
import com.trendenden.backend.session.dto.ReviewResponse;
import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.Review;
import com.trendenden.backend.session.event.BookingReviewed;
import com.trendenden.backend.session.repository.BookingRepository;
import com.trendenden.backend.session.repository.ReviewRepository;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** Manages reviews and ratings. */
@Service
@Transactional
public class ReviewService {

	private final ReviewRepository reviews;
	private final BookingRepository bookings;
	private final UserRepository users;
	private final ApplicationEventPublisher events;

	public ReviewService(ReviewRepository reviews, BookingRepository bookings, UserRepository users,
			ApplicationEventPublisher events) {
		this.reviews = reviews;
		this.bookings = bookings;
		this.users = users;
		this.events = events;
	}

	/** Rates the other participant. */
	public ReviewResponse write(UUID actorId, UUID bookingId, ReviewRequest request) {
		User reviewer = users.findById(actorId)
				.orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "Your account no longer exists."));
		Booking booking = bookings.findDetailedById(bookingId)
				.filter(b -> b.isParticipant(actorId)) // participants only
				.orElseThrow(() -> new NotFoundException("BOOKING_NOT_FOUND", "This booking doesn't exist."));

		Review review = new Review(booking, reviewer, request.stars(), request.comment()); // validates the review
		try {
			reviews.saveAndFlush(review);
		} catch (DataIntegrityViolationException e) {
			if (ServiceSupport.violated(e, "uq_reviews_booking_reviewer")) {
				throw alreadyReviewed(); // only one review per person
			}
			throw e;
		}
		events.publishEvent(BookingReviewed.of(review));
		return ReviewResponse.from(review);
	}

	/** The reviews of one booking, for its participants only. */
	@Transactional(readOnly = true)
	public List<ReviewResponse> forBooking(UUID actorId, UUID bookingId) {
		bookings.findDetailedById(bookingId)
				.filter(b -> b.isParticipant(actorId))
				.orElseThrow(() -> new NotFoundException("BOOKING_NOT_FOUND", "This booking doesn't exist."));
		return reviews.findByBookingId(bookingId).stream().map(ReviewResponse::from).toList();
	}

	/** The reviews a user received, newest first. */
	@Transactional(readOnly = true)
	public Page<ReviewResponse> receivedBy(UUID userId, int page, int size) {
		var pageable = ServiceSupport.page(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
		return reviews.findByRevieweeId(userId, pageable).map(ReviewResponse::from);
	}

	/** A user's average rating and review count. */
	@Transactional(readOnly = true)
	public RatingSummary ratingOf(UUID userId) {
		return new RatingSummary(userId, reviews.averageStarsFor(userId), reviews.countByRevieweeId(userId));
	}

	private static ConflictException alreadyReviewed() {
		return new ConflictException("REVIEW_ALREADY_EXISTS", "You already reviewed this session.");
	}
}
