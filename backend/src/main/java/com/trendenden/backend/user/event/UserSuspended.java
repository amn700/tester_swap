package com.trendenden.backend.user.event;

import java.util.UUID;

/** An account has just been suspended. */
public record UserSuspended(UUID userId) {
}
