package com.trendenden.backend.auth.service;

import com.trendenden.backend.auth.dto.LoginRequest;
import com.trendenden.backend.auth.dto.LoginResponse;
import com.trendenden.backend.auth.dto.TwoFactorLoginRequest;
import com.trendenden.backend.common.exception.ForbiddenException;
import com.trendenden.backend.common.exception.UnauthorizedException;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthService {

	/**
	 * A valid BCrypt hash of a value nobody knows, used to spend the same time verifying a password
	 * for an address that does not exist.
	 */
	private static final String DUMMY_HASH =
			"$2a$10$7EqJtq98hPqEX7fNZaFWoOa0y9pGH0YVYQxWTCRQ8t1sI1Nz9kQ4u";

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final TokenService tokenService;
	private final RefreshTokenService refreshTokenService;
	private final TotpService totpService;

	@Transactional
	public LoginResponse login(LoginRequest request) {
		Optional<User> found = userRepository.findByEmail(
				request.email().trim().toLowerCase(Locale.ROOT));

		// Every failure below answers with the same code and message. Distinguishing
		// "no such email" from "wrong password" would let anyone test an address list
		// against the platform and learn who is registered.
		if (found.isEmpty()) {
			passwordEncoder.matches(request.password(), DUMMY_HASH);
			throw invalidCredentials();
		}

		User user = found.get();

		// An account created through a provider has no password hash. Without this
		// guard, PasswordEncoder.matches(raw, null) is reached with a null hash.
		if (user.getPasswordHash() == null) {
			passwordEncoder.matches(request.password(), DUMMY_HASH);
			throw invalidCredentials();
		}

		if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
			throw invalidCredentials();
		}

		// Deliberately after the password check, not before.
		return afterFirstFactor(user);
	}

	/** Sign-in for a user whom Google or GitHub has already authenticated. */
	@Transactional
	public LoginResponse loginWithProvider(UUID userId) {
		User user = userRepository.findById(userId)
				.orElseThrow(this::invalidCredentials);
		return afterFirstFactor(user);
	}

	/** What every sign-in goes through once the password or the provider is proven. */
	private LoginResponse afterFirstFactor(User user) {
		refuseSuspended(user);

		if (user.isTwoFactorEnabled()) {
			// No session yet: the interim token only unlocks the TOTP endpoint.
			return LoginResponse.twoFactorRequired(
					tokenService.issueTwoFactorChallenge(user).token());
		}

		return completeLogin(user);
	}

	/** A suspended account cannot sign in. */
	private void refuseSuspended(User user) {
		if (user.isSuspended()) {
			throw new ForbiddenException("ACCOUNT_SUSPENDED",
					"This account has been suspended.");
		}
	}

	/** Second half of a 2FA login: the challenge token plus a current TOTP code. */
	@Transactional
	public LoginResponse completeTwoFactorLogin(TwoFactorLoginRequest request) {
		User user = tokenService.parseTwoFactorChallenge(request.challengeToken())
				.flatMap(userRepository::findById)
				.orElseThrow(() -> new UnauthorizedException("INVALID_CHALLENGE",
						"That two-factor challenge is not valid or has expired."));

		// Guards against a challenge issued before 2FA was turned off.
		if (!user.isTwoFactorEnabled()) {
			throw new UnauthorizedException("TWO_FACTOR_NOT_ENABLED",
					"Two-factor authentication is not enabled for this account.");
		}

		// A challenge issued before the suspension stays valid for its own lifetime,
		// so the first half of the login having succeeded is not enough.
		refuseSuspended(user);

		if (!totpService.verify(user.getTwoFactorSecret(), request.code())) {
			throw new UnauthorizedException("INVALID_TOTP_CODE", "That code is not valid.");
		}

		return completeLogin(user);
	}

	/** {@code noRollbackFor}: see {@link RefreshTokenService#rotate}. */
	@Transactional(noRollbackFor = UnauthorizedException.class)
	public LoginResponse refresh(String rawRefreshToken) {
		RefreshTokenService.Rotation rotation = refreshTokenService.rotate(rawRefreshToken);
		TokenService.IssuedToken access = tokenService.issueAccessToken(rotation.user());
		return LoginResponse.completed(
				access.token(), access.expiresAt(), rotation.refreshToken());
	}

	@Transactional
	public void logout(String rawRefreshToken) {
		refreshTokenService.revoke(rawRefreshToken);
	}

	private LoginResponse completeLogin(User user) {
		user.touchLastSeen(Instant.now());
		TokenService.IssuedToken access = tokenService.issueAccessToken(user);
		return LoginResponse.completed(
				access.token(), access.expiresAt(), refreshTokenService.issue(user));
	}

	private UnauthorizedException invalidCredentials() {
		return new UnauthorizedException(
				"INVALID_CREDENTIALS", "Email or password is incorrect.");
	}
}
