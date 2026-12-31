package com.trendenden.backend.friend.event;

import java.util.UUID;

public record FriendAccepted(UUID requestId, UUID requesterId, UUID addresseeId) {}