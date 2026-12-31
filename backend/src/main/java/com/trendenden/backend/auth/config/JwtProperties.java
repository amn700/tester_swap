package com.trendenden.backend.auth.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

/** Signing and lifetime settings, all from the environment. */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(
		String secret,
		String issuer,
		Duration accessTtl,
		Duration refreshTtl,
		Duration twoFactorChallengeTtl
) {
}
