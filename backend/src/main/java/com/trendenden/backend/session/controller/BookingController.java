package com.trendenden.backend.session.controller;

import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.session.dto.BookingRequest;
import com.trendenden.backend.session.dto.BookingResponse;
import com.trendenden.backend.session.service.BookingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/** Booking endpoints. */
@RestController
@Tag(name = "Bookings")
public class BookingController {

	private final BookingService bookings;

	public BookingController(BookingService bookings) {
		this.bookings = bookings;
	}

	@PostMapping("/api/bookings")
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Book a lesson in one of its teacher's free slots (REQUESTED)")
	public BookingResponse book(@AuthenticationPrincipal AuthenticatedUser me, @RequestBody BookingRequest body) {
		return bookings.book(me.id(), body);
	}

	@PostMapping("/api/bookings/{bookingId}/confirm")
	@Operation(summary = "Teacher accepts, before the start (CONFIRMED)")
	public BookingResponse confirm(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID bookingId) {
		return bookings.confirm(me.id(), bookingId);
	}

	@PostMapping("/api/bookings/{bookingId}/complete")
	@Operation(summary = "Teacher marks it done, after the start (COMPLETED)")
	public BookingResponse complete(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID bookingId) {
		return bookings.complete(me.id(), bookingId);
	}

	@PostMapping("/api/bookings/{bookingId}/cancel")
	@Operation(summary = "Either side cancels, before the start (CANCELLED)")
	public BookingResponse cancel(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID bookingId) {
		return bookings.cancel(me.id(), bookingId);
	}

	@GetMapping("/api/bookings/{bookingId}")
	@Operation(summary = "One booking, for its teacher or learner")
	public BookingResponse get(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID bookingId) {
		return bookings.get(me.id(), bookingId);
	}

	// PagedModel gives a stable JSON format
	@GetMapping("/api/me/bookings/learning")
	@Operation(summary = "Bookings where I'm the learner, latest session first (paged)")
	public PagedModel<BookingResponse> learning(@AuthenticationPrincipal AuthenticatedUser me,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		return new PagedModel<>(bookings.myBookingsAsLearner(me.id(), page, size));
	}

	@GetMapping("/api/me/bookings/teaching")
	@Operation(summary = "Bookings of my lessons, latest session first (paged)")
	public PagedModel<BookingResponse> teaching(@AuthenticationPrincipal AuthenticatedUser me,
			@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
		return new PagedModel<>(bookings.myBookingsAsTeacher(me.id(), page, size));
	}
}
