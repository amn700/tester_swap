package com.trendenden.backend.common.security;

/** Account role, mirroring the {@code users.role} CHECK constraint in V10. */
public enum Role {
	USER,
	MODERATOR,
	ADMIN
}
