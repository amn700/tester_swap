package com.trendenden.backend.session.dto;

import java.util.UUID;

/** Request to book a lesson in a slot. */
public record BookingRequest(UUID lessonId, UUID slotId) {
}
