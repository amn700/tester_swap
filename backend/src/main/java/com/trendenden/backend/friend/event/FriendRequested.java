package com.trendenden.backend.friend.event;

import java.util.UUID;

public record FriendRequested(UUID requestId, UUID requesterId, UUID addresseeId) {}