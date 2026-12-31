package com.trendenden.backend.session.event;

import com.trendenden.backend.session.entity.AvailabilitySlot;

import java.time.Instant;
import java.util.UUID;

/** A slot was moved. The previous fields describe the old slot. */
public record SlotMoved(UUID slotId, UUID teacherId, Instant startsAt, Instant endsAt,
		UUID previousSlotId, Instant previousStartsAt, Instant previousEndsAt) implements SlotEvent {

	public static SlotMoved of(SlotDeleted previous, AvailabilitySlot now) {
		return new SlotMoved(now.getId(), now.getTeacher().getId(), now.getStartsAt(), now.getEndsAt(),
				previous.slotId(), previous.startsAt(), previous.endsAt());
	}
}
