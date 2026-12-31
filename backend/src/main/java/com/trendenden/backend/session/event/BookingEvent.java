package com.trendenden.backend.session.event;

import java.util.UUID;

/** Base type of all booking events. Listen after commit. */
public sealed interface BookingEvent
		permits BookingRequested, BookingConfirmed, BookingCancelled, BookingExpired, BookingCompleted,
		BookingReviewed {

	UUID bookingId(); // also the session room id

	UUID lessonId();

	UUID teacherId();

	UUID learnerId();
}
