package com.trendenden.backend.friend.dto;

import com.trendenden.backend.user.entity.User;
import java.util.UUID;

public record FriendResponse(UUID userId, String username, String displayName, String avatarUrl, boolean online) {

    public static FriendResponse from(User u, boolean online) {
        return new FriendResponse(u.getId(), u.getUsername(), u.getDisplayName(), u.getAvatarUrl(), online);
    }
}
