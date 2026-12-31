package com.trendenden.backend.session.service;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.session.dto.SlotRequest;
import com.trendenden.backend.session.dto.SlotResponse;
import com.trendenden.backend.session.entity.AvailabilitySlot;
import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.BookingStatus;
import com.trendenden.backend.session.event.SlotAdded;
import com.trendenden.backend.session.event.SlotDeleted;
import com.trendenden.backend.session.event.SlotMoved;
import com.trendenden.backend.session.repository.AvailabilitySlotRepository;
import com.trendenden.backend.session.repository.BookingRepository;
import com.trendenden.backend.session.repository.SlotBookingStatus;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/** Manages a teacher's slots: add, delete, move, list. */
@Service
@Transactional
public class CalendarService {

	// Constraint names in the database
	private static final String NO_OVERLAP = "no_overlapping_slots";
	private static final String SAME_START = "uq_slots_teacher_start";

	private final AvailabilitySlotRepository slots;
	private final BookingRepository bookings;
	private final UserRepository users;
	private final ApplicationEventPublisher events; // sends events
	private final BookingService bookingService; // expires old requests
	private final Timeline timeline; // checks schedule conflicts

	public CalendarService(AvailabilitySlotRepository slots, BookingRepository bookings, UserRepository users,
			ApplicationEventPublisher events, BookingService bookingService, Timeline timeline) {
		this.slots = slots;
		this.bookings = bookings;
		this.users = users;
		this.events = events;
		this.bookingService = bookingService;
		this.timeline = timeline;
	}

	/** Adds a free slot. */
	public SlotResponse addSlot(UUID actorId, SlotRequest request) {
		User teacher = users.findById(actorId)
				.orElseThrow(() -> new NotFoundException("USER_NOT_FOUND", "Your account no longer exists."));
		AvailabilitySlot slot = new AvailabilitySlot(teacher, request.startsAt(), request.endsAt()); // validates the times

		timeline.lock(actorId); // lock my schedule
		insert(slot);
		events.publishEvent(SlotAdded.of(slot)); // notify listeners
		return SlotResponse.from(slot, null, Instant.now()); // not booked yet
	}

	/** Deletes a slot that has no session. */
	public void deleteSlot(UUID actorId, UUID slotId) {
		AvailabilitySlot slot = findMineForUpdate(actorId, slotId);
		SlotDeleted event = SlotDeleted.of(slot); // created before the delete
		remove(slot);
		events.publishEvent(event);
	}

	/** Moves a slot: deletes the old one and adds a new one. */
	public SlotResponse moveSlot(UUID actorId, UUID slotId, SlotRequest request) {
		timeline.lock(actorId); // lock my schedule first
		AvailabilitySlot old = findMineForUpdate(actorId, slotId);
		AvailabilitySlot moved = new AvailabilitySlot(old.getTeacher(), request.startsAt(), request.endsAt()); // validates the times

		SlotDeleted previous = SlotDeleted.of(old); // kept for the event
		remove(old);
		// Delete now, so the new slot doesn't overlap the old one
		slots.flush();
		insert(moved);
		events.publishEvent(SlotMoved.of(previous, moved)); // notify listeners
		return SlotResponse.from(moved, null, Instant.now()); // not booked yet
	}

	/** Finds my slot and locks it, or throws a 404. */
	private AvailabilitySlot findMineForUpdate(UUID actorId, UUID slotId) {
		return slots.findByIdForUpdate(slotId) // locked until commit
				.filter(s -> s.belongsTo(actorId))
				.orElseThrow(() -> new NotFoundException("SLOT_NOT_FOUND", "This slot doesn't exist."));
	}

	/** Checks for conflicts and saves the slot. */
	private void insert(AvailabilitySlot slot) {
		UUID teacherId = slot.getTeacher().getId();
		// Can't teach while learning
		var learning = timeline.learning(teacherId, slot.getStartsAt(), slot.getEndsAt());
		if (!learning.isEmpty()) {
			throw new ConflictException("YOU_ARE_BUSY", "You are learning at this time.",
					Map.of("conflicts", learning));
		}
		// The database refuses overlapping slots
		try {
			slots.saveAndFlush(slot); // save now to catch the error here
		} catch (DataIntegrityViolationException e) {
			if (ServiceSupport.violated(e, NO_OVERLAP) || ServiceSupport.violated(e, SAME_START)) {
				throw slotOverlap();
			}
			throw e; // unexpected error
		}
	}

	/** Checks the slot can be removed and deletes it. */
	private void remove(AvailabilitySlot slot) {
		// The slot's active booking, if any
		Booking live = bookings.findFirstBySlotIdAndStatusNot(slot.getId(), BookingStatus.CANCELLED).orElse(null);
		if (live != null) {
			if (!slot.hasStarted()) { // booked, not started
				throw new ConflictException("SLOT_BOOKED", "This slot is booked. Cancel the booking first.");
			}
			if (live.getStatus() != BookingStatus.REQUESTED) { // session took place
				throw new BadRequestException("SLOT_STARTED", "This session has already started.");
			}
			bookingService.expire(live.getId()); // close the unanswered request
			// Delete the booking first, or Hibernate fails on commit
			bookings.delete(live);
		}
		slots.delete(slot); // cancelled bookings are deleted too
	}

	/** My slots that haven't ended. */
	@Transactional(readOnly = true)
	public List<SlotResponse> myCalendar(UUID actorId) {
		Instant now = Instant.now();
		Map<UUID, BookingStatus> live = bookings.findLiveStatusBySlot(actorId, now).stream() // one query for all slots
				.collect(Collectors.toMap(SlotBookingStatus::slotId, SlotBookingStatus::status));
		return slots.findByTeacherIdAndEndsAtAfterOrderByStartsAt(actorId, now).stream()
				.map(slot -> SlotResponse.from(slot, live.get(slot.getId()), now)) // null = not booked
				.toList();
	}

	/** A teacher's free slots. */
	@Transactional(readOnly = true)
	public List<SlotResponse> freeSlots(UUID teacherId) {
		Instant now = Instant.now();
		return slots.findFreeSlots(teacherId, now).stream()
				.map(slot -> SlotResponse.from(slot, null, now))
				.toList();
	}

	private static ConflictException slotOverlap() {
		return new ConflictException("SLOT_OVERLAP", "This time overlaps another slot in your calendar.");
	}
}
