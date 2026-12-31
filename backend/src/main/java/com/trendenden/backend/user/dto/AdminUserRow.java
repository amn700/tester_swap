package com.trendenden.backend.user.dto;

import com.trendenden.backend.common.security.Role;
import com.trendenden.backend.user.entity.User;

import java.time.Instant;
import java.util.UUID;

/** One row of the admin member list. */
public record AdminUserRow(
		UUID id,
		String username,
		String displayName,
		String email,
		String avatarUrl,
		Role role,
		AccountStatus status,
		Instant createdAt,
		Instant lastSeen
) {

	/** Derived from {@code suspended_at} rather than stored, so the two cannot disagree. */
	public enum AccountStatus {
		ACTIVE,
		SUSPENDED
	}

	public static AdminUserRow from(User user) {
		return new AdminUserRow(
				user.getId(),
				user.getUsername(),
				user.getDisplayName(),
				user.getEmail(),
				user.getAvatarUrl(),
				user.getRole(),
				user.isSuspended() ? AccountStatus.SUSPENDED : AccountStatus.ACTIVE,
				user.getCreatedAt(),
				user.getLastSeen());
	}
}
