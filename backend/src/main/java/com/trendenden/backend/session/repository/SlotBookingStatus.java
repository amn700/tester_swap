package com.trendenden.backend.session.repository;

import com.trendenden.backend.session.entity.BookingStatus;

import java.util.UUID;

/** A slot and its booking status. */
public record SlotBookingStatus(UUID slotId, BookingStatus status) {
}
