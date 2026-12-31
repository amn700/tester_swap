package com.trendenden.backend.user.dto;

import com.trendenden.backend.common.security.Role;
import com.trendenden.backend.user.entity.User;

import java.time.Instant;
import java.util.UUID;

/**
 * The account side of one member's page in the admin app: everything in {@link AdminUserRow} plus
 * the fields a single-member view shows.
 */
public record AdminUserDetail(
		UUID id,
		String username,
		String displayName,
		String firstName,
		String lastName,
		String email,
		String bio,
		String avatarUrl,
		String timezone,
		Role role,
		AdminUserRow.AccountStatus status,
		Instant suspendedAt,
		boolean emailVerified,
		boolean twoFactorEnabled,
		Instant createdAt,
		Instant lastSeen
) {

	public static AdminUserDetail from(User user) {
		return new AdminUserDetail(
				user.getId(),
				user.getUsername(),
				user.getDisplayName(),
				user.getFirstName(),
				user.getLastName(),
				user.getEmail(),
				user.getBio(),
				user.getAvatarUrl(),
				user.getTimezone(),
				user.getRole(),
				user.isSuspended()
						? AdminUserRow.AccountStatus.SUSPENDED
						: AdminUserRow.AccountStatus.ACTIVE,
				user.getSuspendedAt(),
				user.isEmailVerified(),
				user.isTwoFactorEnabled(),
				user.getCreatedAt(),
				user.getLastSeen());
	}
}
