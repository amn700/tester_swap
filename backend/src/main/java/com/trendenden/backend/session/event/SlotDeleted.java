package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.AvailabilitySlot;

import java.time.Instant;
import java.util.UUID;

/** A slot was deleted. Create this event before the delete. */
public record SlotDeleted(UUID slotId, UUID teacherId, Instant startsAt, Instant endsAt) implements SlotEvent {

	public static SlotDeleted of(AvailabilitySlot s) {
		return new SlotDeleted(s.getId(), s.getTeacher().getId(), s.getStartsAt(), s.getEndsAt());
	}
}
