package com.trendenden.backend.session.dto;

import java.time.Instant;

/** Request to add or move a slot (UTC times). */
public record SlotRequest(Instant startsAt, Instant endsAt) {
}
