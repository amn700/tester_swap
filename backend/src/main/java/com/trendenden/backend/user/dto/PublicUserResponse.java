package com.trendenden.backend.user.dto;

import com.trendenden.backend.user.entity.User;

import java.time.Instant;
import java.util.UUID;

/** What anyone else sees. */
public record PublicUserResponse(
		UUID id,
		String username,
		String displayName,
		String bio,
		String avatarUrl,
		String timezone,
		Instant createdAt
) {

	public static PublicUserResponse from(User user) {
		return new PublicUserResponse(
				user.getId(),
				user.getUsername(),
				user.getDisplayName(),
				user.getBio(),
				user.getAvatarUrl(),
				user.getTimezone(),
				user.getCreatedAt()
		);
	}
}
