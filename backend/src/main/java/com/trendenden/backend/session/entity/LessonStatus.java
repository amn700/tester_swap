package com.trendenden.backend.session.entity;

/** The lesson's status. */
public enum LessonStatus {

	DRAFT, // not published yet
	ACTIVE, // visible and bookable
	PAUSED // hidden, existing bookings are kept

}
