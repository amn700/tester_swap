package com.trendenden.backend.session.dto;

/** The current state of a slot. */
public enum SlotState {
	AVAILABLE, // free
	BOOKED, // booked, not started
	IN_SESSION, // session in progress
	DONE, // session finished
	UNUSED // started without a session
}
