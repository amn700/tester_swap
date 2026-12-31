package com.trendenden.backend.friend.dto;

import com.trendenden.backend.user.entity.User;
import java.time.Instant;
import java.util.UUID;

// "user" = the other side: who sent it (incoming) or who receives it (outgoing).
public record FriendRequestResponse(UUID requestId, UUID userId, String username, String displayName,
                                    String avatarUrl, Instant createdAt) {

    public static FriendRequestResponse of(UUID requestId, User other, Instant createdAt) {
        return new FriendRequestResponse(requestId, other.getId(), other.getUsername(),
                other.getDisplayName(), other.getAvatarUrl(), createdAt);
    }
}