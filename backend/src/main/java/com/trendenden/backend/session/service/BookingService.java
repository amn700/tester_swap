package com.trendenden.backend.session.service;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.session.dto.BookingRequest;
import com.trendenden.backend.session.dto.BookingResponse;
import com.trendenden.backend.session.dto.BusyConflict;
import com.trendenden.backend.session.entity.AvailabilitySlot;
import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.BookingStatus;
import com.trendenden.backend.session.entity.Lesson;
import com.trendenden.backend.session.event.BookingCancelled;
import com.trendenden.backend.session.event.BookingCompleted;
import com.trendenden.backend.session.event.BookingConfirmed;
import com.trendenden.backend.session.event.BookingEvent;
import com.trendenden.backend.session.event.BookingExpired;
import com.trendenden.backend.session.event.BookingRequested;
import com.trendenden.backend.session.repository.AvailabilitySlotRepository;
import com.trendenden.backend.session.repository.BookingRepository;
import com.trendenden.backend.session.repository.LessonRepository;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.event.UserSuspended;
import com.trendenden.backend.user.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.function.Function;

/** Manages bookings: book, confirm, complete, cancel. */
@Service
@Transactional
public class BookingService {

	private final BookingRepository bookings;
	private final AvailabilitySlotRepository slots;
	private final LessonRepository lessons;
	private final UserRepository users;
	private final ApplicationEventPublisher events; // sends events
	private final Timeline timeline; // checks schedule conflicts

	public BookingService(BookingRepository bookings, AvailabilitySlotRepository slots,
			LessonRepository lessons, UserRepository users, ApplicationEventPublisher events, Timeline timeline) {
		this.bookings = bookings;
		this.slots = slots;
		this.lessons = lessons;
		this.users = users;
		this.events = events;
		this.timeline = timeline;
	}

	/** Creates a booking request. */
	public BookingResponse book(UUID actorId, BookingRequest request) {
		if (request.lessonId() == null || request.slotId() == null) { // both are required
			throw new BadRequestException("BOOKING_FIELDS_REQUIRED", "Pick a lesson and a time slot.");
		}
		User learner = users.findById(actorId)
				.orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "Your account no longer exists."));
		Lesson lesson = lessons.findById(request.lessonId()).orElseThrow(BookingService::lessonNotFound);
		AvailabilitySlot slot = slots.findById(request.slotId()).orElseThrow(BookingService::slotNotFound);
		// Lock both users' schedules
		timeline.lock(actorId, lesson.getTeacher().getId());
		// Ask again: one of them may have been suspended while we waited for the lock
		if (lessons.anySuspended(List.of(actorId, lesson.getTeacher().getId()))) {
			throw new BadRequestException("LESSON_NOT_BOOKABLE", "This lesson isn't open for booking.");
		}

		if (bookings.existsBySlotIdAndStatusNot(slot.getId(), BookingStatus.CANCELLED)) { // slot already taken
			throw slotTaken();
		}
		Booking booking = new Booking(slot, lesson, learner); // validates the booking
		List<BusyConflict> busy = timeline.conflicts(actorId, slot.getStartsAt(), slot.getEndsAt());
		if (!busy.isEmpty()) {
			throw youAreBusy(busy);
		}
		try {
			bookings.saveAndFlush(booking);
		} catch (DataIntegrityViolationException e) {
			// Another request changed the data first
			if (ServiceSupport.violated(e, "uq_bookings_open_slot")) {
				throw slotTaken(); // slot just booked
			}
			if (ServiceSupport.violated(e, "bookings_slot_id_fkey")) {
				throw slotNotFound(); // slot just deleted
			}
			if (ServiceSupport.violated(e, "bookings_lesson_id_fkey")) {
				throw lessonNotFound(); // lesson just deleted
			}
			throw e;
		}
		events.publishEvent(BookingRequested.of(booking)); // notify listeners
		return BookingResponse.from(booking);
	}

	/** 409 error with the list of conflicts. */
	static ConflictException youAreBusy(List<BusyConflict> conflicts) {
		boolean onlyFreeSlots = conflicts.stream().allMatch(c -> c.type() == BusyConflict.Type.FREE_SLOT);
		String message = onlyFreeSlots
				? "You have a free slot in your calendar at this time. Remove it to book this lesson."
				: "You are already teaching or learning at this time.";
		return new ConflictException("YOU_ARE_BUSY", message, Map.of("conflicts", conflicts));
	}

	/** The teacher accepts a request. */
	public BookingResponse confirm(UUID actorId, UUID bookingId) {
		return change(actorId, bookingId, b -> b.confirm(actorId), BookingConfirmed::of);
	}

	/** The teacher marks a session done. */
	public BookingResponse complete(UUID actorId, UUID bookingId) {
		return change(actorId, bookingId, b -> b.complete(actorId), BookingCompleted::of);
	}

	/** Either participant cancels before the start. */
	public BookingResponse cancel(UUID actorId, UUID bookingId) {
		return change(actorId, bookingId, b -> b.cancel(), b -> BookingCancelled.of(b, actorId));
	}

	/** Expires a request. Returns false if nothing changed. */
	public boolean expire(UUID bookingId) {
		// Lock it so it can't change meanwhile
		Booking booking = bookings.findByIdForUpdate(bookingId).orElse(null);
		if (booking == null || !booking.expire()) { // missing or already handled
			return false;
		}
		bookings.flush();
		events.publishEvent(BookingExpired.of(booking));
		return true;
	}

	/** Completes a finished session. Returns false if nothing changed. */
	public boolean autoComplete(UUID bookingId) {
		// Lock it so it can't change meanwhile
		Booking booking = bookings.findByIdForUpdate(bookingId).orElse(null);
		if (booking == null || !booking.autoComplete()) {
			return false;
		}
		bookings.flush();
		events.publishEvent(BookingCompleted.of(booking));
		return true;
	}

	/** One booking, for its participants only. */
	@Transactional(readOnly = true)
	public BookingResponse get(UUID actorId, UUID bookingId) {
		Booking booking = bookings.findDetailedById(bookingId)
				.filter(b -> b.isParticipant(actorId))
				.orElseThrow(BookingService::bookingNotFound);
		return BookingResponse.from(booking);
	}

	/** My bookings as a learner, latest first. */
	@Transactional(readOnly = true)
	public Page<BookingResponse> myBookingsAsLearner(UUID actorId, int page, int size) {
		return bookings.findByLearnerId(actorId, latestFirst(page, size)).map(BookingResponse::from);
	}

	/** My bookings as a teacher, latest first. */
	@Transactional(readOnly = true)
	public Page<BookingResponse> myBookingsAsTeacher(UUID actorId, int page, int size) {
		return bookings.findByLessonTeacherId(actorId, latestFirst(page, size)).map(BookingResponse::from);
	}

	// Locks the booking, applies the action, sends the event
	private BookingResponse change(UUID actorId, UUID bookingId, Consumer<Booking> action,
			Function<Booking, BookingEvent> event) {
		Booking booking = bookings.findByIdForUpdate(bookingId) // locked until commit
				.filter(b -> b.isParticipant(actorId))
				.orElseThrow(BookingService::bookingNotFound);
		action.accept(booking); // checks the rules
		bookings.flush(); // save now
		events.publishEvent(event.apply(booking)); // notify listeners
		return BookingResponse.from(booking);
	}

	/** Cancels a suspended user's open bookings, in the same transaction as the suspension. */
	@EventListener
	public void on(UserSuspended e) {
		timeline.lock(e.userId()); // a booking in progress finishes first, then we see it
		for (UUID id : bookings.findOpenIdsOf(e.userId(), Instant.now())) {
			Booking booking = bookings.findByIdForUpdate(id).orElse(null); // locked until commit
			if (booking != null && booking.cancelBySuspension()) {
				// Cancelled "by" the suspended user, so the other side is notified
				events.publishEvent(BookingCancelled.of(booking, e.userId()));
			}
		}
	}

	private static Pageable latestFirst(int page, int size) {
		return ServiceSupport.page(page, size, Sort.by(Sort.Direction.DESC, "slot.startsAt"));
	}

	private static NotFoundException bookingNotFound() {
		return new NotFoundException("BOOKING_NOT_FOUND", "This booking doesn't exist.");
	}

	private static NotFoundException lessonNotFound() {
		return new NotFoundException("LESSON_NOT_FOUND", "This lesson doesn't exist.");
	}

	private static NotFoundException slotNotFound() {
		return new NotFoundException("SLOT_NOT_FOUND", "This time slot doesn't exist any more.");
	}

	private static ConflictException slotTaken() {
		return new ConflictException("SLOT_TAKEN", "Someone just booked this time slot. Pick another one.");
	}
}
