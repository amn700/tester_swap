package com.trendenden.backend.auth.service;

import com.trendenden.backend.auth.config.JwtProperties;
import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.common.security.Role;
import com.trendenden.backend.common.security.TokenParser;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.repository.UserRepository;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtIssuerValidator;
import org.springframework.security.oauth2.jwt.JwtTimestampValidator;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Issues and verifies access JWTs, signed with HS256. */
@Service
public class TokenService implements TokenParser {

	/** Marks the interim token issued between password and TOTP check. */
	static final String SCOPE_CLAIM = "scp";
	static final String SCOPE_TWO_FACTOR = "2fa";

	private static final String USERNAME_CLAIM = "username";
	private static final String ROLE_CLAIM = "role";

	/** HS256 needs a key at least as long as its output: 256 bits. */
	private static final int MIN_SECRET_BYTES = 32;

	private final JwtProperties properties;
	private final UserRepository userRepository;
	private final JwtEncoder encoder;
	private final NimbusJwtDecoder decoder;

	public TokenService(JwtProperties properties, UserRepository userRepository) {
		this.properties = properties;
		this.userRepository = userRepository;

		// Checked at startup, so a configuration mistake is a refusal to boot rather than a
		// 500 on the first login.
		if (properties.secret().isBlank()) {
			throw new IllegalStateException("APP_JWT_SECRET is not set. It has no default on "
					+ "purpose; copy .env.example to .env for local development.");
		}
		byte[] secret = properties.secret().getBytes(StandardCharsets.UTF_8);
		if (secret.length < MIN_SECRET_BYTES) {
			throw new IllegalStateException("app.jwt.secret must be at least "
					+ MIN_SECRET_BYTES + " bytes for HS256, got " + secret.length);
		}

		SecretKey key = new SecretKeySpec(secret, "HmacSHA256");
		this.encoder = NimbusJwtEncoder.withSecretKey(key).algorithm(MacAlgorithm.HS256).build();
		this.decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();

		// Stricter than Spring's defaults, which accept a token for one more minute after it
		// expired, and accept a token that has no expiry at all.
		JwtTimestampValidator expiry = new JwtTimestampValidator(Duration.ZERO);
		expiry.setAllowEmptyExpiryClaim(false);
		this.decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
				expiry, new JwtIssuerValidator(properties.issuer())));
	}

	/** The short-lived token sent on every request. */
	public IssuedToken issueAccessToken(User user) {
		return issue(claimsFor(user, properties.accessTtl())
				.claim(USERNAME_CLAIM, user.getUsername())
				.claim(ROLE_CLAIM, user.getRole().name())
				.build());
	}

	/** Proves the password step passed, nothing more. */
	public IssuedToken issueTwoFactorChallenge(User user) {
		return issue(claimsFor(user, properties.twoFactorChallengeTtl())
				.claim(SCOPE_CLAIM, SCOPE_TWO_FACTOR)
				.build());
	}

	/** @return the user id the challenge was issued for, or empty if it is not valid */
	public Optional<UUID> parseTwoFactorChallenge(String token) {
		return verify(token)
				.filter(jwt -> SCOPE_TWO_FACTOR.equals(jwt.getClaim(SCOPE_CLAIM)))
				.flatMap(this::subjectOf);
	}

	/** {@inheritDoc} */
	@Override
	public Optional<AuthenticatedUser> parse(String token) {
		return verify(token)
				// A 2FA challenge is signed with the same key, so without this check it
				// would authenticate as a full session and skip the TOTP step entirely.
				.filter(jwt -> jwt.getClaim(SCOPE_CLAIM) == null)
				.flatMap(this::callerOf)
				.flatMap(this::asTheAccountIsNow);
	}

	/** The claims say who the caller was when the token was issued, up to 15 minutes ago. */
	private Optional<AuthenticatedUser> asTheAccountIsNow(AuthenticatedUser claimed) {
		return userRepository.findById(claimed.id())
				.filter(user -> !user.isSuspended())
				.map(user -> new AuthenticatedUser(user.getId(), user.getUsername(), user.getRole()));
	}

	private Optional<AuthenticatedUser> callerOf(Jwt jwt) {
		String username = jwt.getClaimAsString(USERNAME_CLAIM);
		String role = jwt.getClaimAsString(ROLE_CLAIM);
		if (username == null || role == null) {
			return Optional.empty();
		}
		try {
			Role known = Role.valueOf(role);
			return subjectOf(jwt).map(id -> new AuthenticatedUser(id, username, known));
		}
		catch (IllegalArgumentException ex) {
			// A role that no longer exists in the enum. Refuse rather than guess, so
			// removing a role immediately invalidates its tokens.
			return Optional.empty();
		}
	}

	/** What both kinds of token have in common. */
	private JwtClaimsSet.Builder claimsFor(User user, Duration lifetime) {
		Instant now = Instant.now();
		return JwtClaimsSet.builder()
				.subject(user.getId().toString())
				.issuer(properties.issuer())
				.issuedAt(now)
				.expiresAt(now.plus(lifetime));
	}

	private IssuedToken issue(JwtClaimsSet claims) {
		String token = encoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
		return new IssuedToken(token, claims.getExpiresAt());
	}

	/** Checks signature, issuer and expiry. Any failure yields empty. */
	private Optional<Jwt> verify(String token) {
		if (token == null || token.isBlank()) {
			return Optional.empty();
		}
		try {
			return Optional.of(decoder.decode(token));
		}
		catch (JwtException ex) {
			return Optional.empty();
		}
	}

	private Optional<UUID> subjectOf(Jwt jwt) {
		try {
			return Optional.ofNullable(jwt.getSubject()).map(UUID::fromString);
		}
		catch (IllegalArgumentException ex) {
			return Optional.empty();
		}
	}

	public record IssuedToken(String token, Instant expiresAt) {
	}
}
