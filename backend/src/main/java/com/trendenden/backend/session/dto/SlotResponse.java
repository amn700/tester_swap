package com.trendenden.backend.session.dto;

import com.trendenden.backend.session.entity.AvailabilitySlot;
import com.trendenden.backend.session.entity.BookingStatus;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/** Slot details sent to the frontend. */
public record SlotResponse(
		UUID id,
		UUID teacherId,
		Instant startsAt,
		Instant endsAt,
		long durationMinutes,
		boolean booked,
		boolean started,
		SlotState state) {

	/** Converts a slot. {@code liveStatus} is null if not booked. */
	public static SlotResponse from(AvailabilitySlot slot, BookingStatus liveStatus, Instant now) {
		boolean booked = liveStatus != null;
		boolean started = !now.isBefore(slot.getStartsAt());
		SlotState state;
		if (!started) {
			state = booked ? SlotState.BOOKED : SlotState.AVAILABLE;
		} else if (liveStatus == BookingStatus.CONFIRMED) {
			state = SlotState.IN_SESSION;
		} else if (liveStatus == BookingStatus.COMPLETED) {
			state = SlotState.DONE; // session finished early
		} else {
			state = SlotState.UNUSED; // started without a session
		}
		return new SlotResponse(
				slot.getId(),
				slot.getTeacher().getId(),
				slot.getStartsAt(),
				slot.getEndsAt(),
				Duration.between(slot.getStartsAt(), slot.getEndsAt()).toMinutes(),
				booked,
				started,
				state);
	}
}
