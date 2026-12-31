package com.trendenden.backend.session.dto;

import java.time.Instant;
import java.util.UUID;

/** Something in the user's schedule that overlaps. */
public record BusyConflict(Type type, UUID id, Instant startsAt, Instant endsAt) {

	public enum Type {
		FREE_SLOT, // own free slot
		BOOKED_SLOT, // own booked slot (teaching)
		BOOKING // own booking (learning)
	}
}
