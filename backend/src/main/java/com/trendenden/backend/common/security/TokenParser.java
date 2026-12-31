package com.trendenden.backend.common.security;

import java.util.Optional;

/** Turns a raw access token into the caller it identifies. */
public interface TokenParser {

	/** expired, its signature does not verify, or the account is suspended or gone. */
	Optional<AuthenticatedUser> parse(String token);
}
