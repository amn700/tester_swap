package com.trendenden.backend.auth.service;

import com.trendenden.backend.auth.dto.TotpConfirmRequest;
import com.trendenden.backend.auth.dto.TotpDisableRequest;
import com.trendenden.backend.auth.dto.TotpEnrollRequest;
import com.trendenden.backend.auth.dto.TotpEnrollResponse;
import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.UnauthorizedException;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Enrolment is two calls on purpose. */
@Service
@RequiredArgsConstructor
public class TwoFactorService {

	private final UserService userService;
	private final TotpService totpService;
	private final PasswordEncoder passwordEncoder;
	private final RefreshTokenService refreshTokenService;

	@Transactional
	public TotpEnrollResponse startEnrolment(UUID userId, TotpEnrollRequest request) {
		User user = userService.getById(userId);
		if (user.isTwoFactorEnabled()) {
			throw new ConflictException("TWO_FACTOR_ALREADY_ENABLED",
					"Two-factor authentication is already enabled.");
		}

		// Turning 2FA off needs the password, so an account without one could switch it on
		// but never off again.
		if (user.getPasswordHash() == null) {
			throw new ConflictException("PASSWORD_NOT_SET",
					"This account signs in through a provider and has no password.");
		}

		// Without this, a stolen access token could enrol the thief's own phone and lock
		// the owner out.
		requirePassword(user, request.password());

		String secret = totpService.generateSecret();

		// Stored encrypted but with the flag still off, so an abandoned enrolment leaves
		// the account exactly as reachable as before.
		user.stageTwoFactorSecret(totpService.encrypt(secret));

		return new TotpEnrollResponse(secret,
				totpService.buildOtpAuthUri(secret, user.getEmail()));
	}

	@Transactional
	public void confirmEnrolment(UUID userId, TotpConfirmRequest request) {
		User user = userService.getById(userId);
		if (user.isTwoFactorEnabled()) {
			throw new ConflictException("TWO_FACTOR_ALREADY_ENABLED",
					"Two-factor authentication is already enabled.");
		}

		// Checked against the staged secret, never one sent by the caller: only
		// startEnrolment stages it, so the password step cannot be skipped. Nothing staged
		// means no code can match.
		if (!totpService.verify(user.getTwoFactorSecret(), request.code())) {
			throw new BadRequestException("INVALID_TOTP_CODE",
					"That code does not match the secret.");
		}

		user.enableTwoFactor(user.getTwoFactorSecret());

		// Other sessions were established without a second factor. Ending them means
		// enabling 2FA actually protects the account rather than only new logins.
		refreshTokenService.revokeAllForUser(userId);
	}

	@Transactional
	public void disable(UUID userId, TotpDisableRequest request) {
		User user = userService.getById(userId);

		// The password is re-checked because the access token alone is not enough: if one
		// were stolen, turning off the second factor would be the attacker's first move.
		requirePassword(user, request.password());

		user.disableTwoFactor();
		refreshTokenService.revokeAllForUser(userId);
	}

	private void requirePassword(User user, String password) {
		if (user.getPasswordHash() == null
				|| !passwordEncoder.matches(password, user.getPasswordHash())) {
			throw new UnauthorizedException("INVALID_CREDENTIALS", "Password is incorrect.");
		}
	}
}
