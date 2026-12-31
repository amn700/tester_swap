package com.trendenden.backend.common.security;

import java.util.UUID;

/** Ends every live session of a user. */
public interface SessionRevoker {

	/**
	 * @return how many live tokens were revoked, for the audit line
	 */
	int revokeAllForUser(UUID userId);
}
