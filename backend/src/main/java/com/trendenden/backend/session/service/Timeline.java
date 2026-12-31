package com.trendenden.backend.session.service;

import com.trendenden.backend.session.dto.BusyConflict;
import com.trendenden.backend.session.entity.AvailabilitySlot;
import com.trendenden.backend.session.entity.Booking;
import com.trendenden.backend.session.entity.BookingStatus;
import com.trendenden.backend.session.repository.AvailabilitySlotRepository;
import com.trendenden.backend.session.repository.BookingRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.ResultSetExtractor;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

/** A user's schedule: prevents teaching and learning at the same time. */
@Component
class Timeline {

	private final AvailabilitySlotRepository slots;
	private final BookingRepository bookings;
	private final JdbcTemplate jdbc;

	Timeline(AvailabilitySlotRepository slots, BookingRepository bookings, JdbcTemplate jdbc) {
		this.slots = slots;
		this.bookings = bookings;
		this.jdbc = jdbc;
	}

	/** Locks the users' schedules until the transaction ends. */
	void lock(UUID... userIds) {
		Stream.of(userIds)
				.map(id -> id.getMostSignificantBits() ^ id.getLeastSignificantBits()) // one key per user
				.distinct()
				.sorted()
				.forEach(key -> jdbc.query("SELECT pg_advisory_xact_lock(?)", (ResultSetExtractor<Void>) rs -> null, key));
	}

	/** Everything that overlaps this time range. */
	List<BusyConflict> conflicts(UUID userId, Instant startsAt, Instant endsAt) {
		List<BusyConflict> found = new ArrayList<>(ownSlots(userId, startsAt, endsAt));
		found.addAll(learning(userId, startsAt, endsAt));
		return found;
	}

	/** My slots that overlap this time range. */
	List<BusyConflict> ownSlots(UUID userId, Instant startsAt, Instant endsAt) {
		Instant now = Instant.now();
		List<BusyConflict> found = new ArrayList<>();
		for (AvailabilitySlot s : slots.findOverlapping(userId, startsAt, endsAt)) {
			Booking live = bookings.findFirstBySlotIdAndStatusNot(s.getId(), BookingStatus.CANCELLED).orElse(null);
			// Removable: not booked, or an old unanswered request
			boolean removable = live == null || (!now.isBefore(s.getStartsAt()) && live.getStatus() == BookingStatus.REQUESTED);
			found.add(new BusyConflict(removable ? BusyConflict.Type.FREE_SLOT : BusyConflict.Type.BOOKED_SLOT,
					s.getId(), s.getStartsAt(), s.getEndsAt()));
		}
		return found;
	}

	/** My bookings as a learner that overlap this time range. */
	List<BusyConflict> learning(UUID userId, Instant startsAt, Instant endsAt) {
		return bookings.findLiveAsLearnerOverlapping(userId, startsAt, endsAt).stream()
				.map(b -> new BusyConflict(BusyConflict.Type.BOOKING, b.getId(), b.getSlot().getStartsAt(), b.getSlot().getEndsAt()))
				.toList();
	}
}
