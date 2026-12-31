package com.trendenden.backend.friend.dto;

import java.util.UUID;

// How many messages from this friend I haven't read yet.
public record UnreadCountResponse(UUID userId, long count) {}