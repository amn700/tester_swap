package com.trendenden.backend.auth.service;

import com.trendenden.backend.auth.dto.ChangePasswordRequest;
import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.UnauthorizedException;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Changing your own password while signed in. */
@Service
@RequiredArgsConstructor
public class PasswordService {

	private final UserService userService;
	private final PasswordEncoder passwordEncoder;
	private final RefreshTokenService refreshTokenService;

	@Transactional
	public void change(UUID userId, ChangePasswordRequest request) {
		User user = userService.getById(userId);

		// An account created through a provider has never had a password, so there is no
		// current one to prove. Setting a first password is a different flow.
		if (user.getPasswordHash() == null) {
			throw new ConflictException("PASSWORD_NOT_SET",
					"This account signs in through a provider and has no password.");
		}

		if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
			throw new UnauthorizedException("INVALID_CREDENTIALS", "Password is incorrect.");
		}

		user.changePasswordHash(passwordEncoder.encode(request.newPassword()));

		// A password change is what a user does when they think someone else got in. Every
		// refresh token is ended, this device's included, so a stolen one stops working at
		// once. Access tokens already issued still run out within their short lifetime.
		refreshTokenService.revokeAllForUser(userId);
	}
}
