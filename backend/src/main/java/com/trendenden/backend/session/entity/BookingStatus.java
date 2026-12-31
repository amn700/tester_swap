package com.trendenden.backend.session.entity;

import java.util.EnumSet;
import java.util.Set; 

/** The booking's status and its allowed moves. */
public enum BookingStatus {

	REQUESTED, // waiting for the teacher
	CONFIRMED, // accepted by the teacher
	COMPLETED, // session done
	CANCELLED; // cancelled, slot is free again

	// The next allowed statuses
	private Set<BookingStatus> allowedNext() {
		return switch (this) {
			case REQUESTED -> EnumSet.of(CONFIRMED, CANCELLED); // accepted or cancelled
			case CONFIRMED -> EnumSet.of(COMPLETED, CANCELLED); // done or cancelled
			case COMPLETED, CANCELLED -> EnumSet.noneOf(BookingStatus.class); // final
		};
	}

	/** Can this status move to {@code next}? */
	public boolean canMoveTo(BookingStatus next) {
		return allowedNext().contains(next);
	}

}
