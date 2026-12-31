package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.AvailabilitySlot;

import java.time.Instant;
import java.util.UUID;

/** A slot was added. Notify the teacher. */
public record SlotAdded(UUID slotId, UUID teacherId, Instant startsAt, Instant endsAt) implements SlotEvent {

	public static SlotAdded of(AvailabilitySlot s) {
		return new SlotAdded(s.getId(), s.getTeacher().getId(), s.getStartsAt(), s.getEndsAt());
	}
}
