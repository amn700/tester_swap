package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.BookingStatus;

/** A count for one booking status. */
public record StatusCount(BookingStatus status, long count) {
}
