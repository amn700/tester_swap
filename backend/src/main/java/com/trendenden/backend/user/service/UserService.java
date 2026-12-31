package com.trendenden.backend.user.service;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.user.dto.RegisterRequest;
import com.trendenden.backend.user.dto.UpdateProfileRequest;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.time.DateTimeException;
import java.time.ZoneId;
import java.util.Locale;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class UserService {

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;

	@Transactional
	public User register(RegisterRequest request) {
		String username = normalise(request.username());
		String email = normalise(request.email());

		// A friendly 409 for the common case. It is not the real guarantee: two concurrent
		// registrations can both pass these checks, and the unique indexes from V10 stop
		// the second INSERT. GlobalExceptionHandler turns that into a 409 as well.
		if (userRepository.existsByUsername(username)) {
			throw new ConflictException("USERNAME_TAKEN", "That username is already taken.");
		}
		if (userRepository.existsByEmail(email)) {
			throw new ConflictException("EMAIL_TAKEN", "That email is already registered.");
		}

		// V10 makes display_name NOT NULL and email signup has no display name to copy,
		// so without this fallback every registration would fail on the constraint.
		String displayName = StringUtils.hasText(request.displayName())
				? request.displayName().trim()
				: username;

		User user = User.createLocal(username, email, displayName,
				passwordEncoder.encode(request.password()));
		return userRepository.save(user);
	}

	@Transactional(readOnly = true)
	public User getById(UUID id) {
		return userRepository.findById(id).orElseThrow(
				() -> new NotFoundException("USER_NOT_FOUND", "No user with that id."));
	}

	@Transactional(readOnly = true)
	public boolean isUsernameAvailable(String username) {
		return !userRepository.existsByUsername(normalise(username));
	}

	@Transactional
	public User updateProfile(UUID userId, UpdateProfileRequest request) {
		User user = getById(userId);

		// Rejected here rather than by a regex: the JDK's zone database is the only
		// authority on what is a real zone, and a bad value would otherwise only surface
		// when the frontend tried to render a time with it.
		if (StringUtils.hasText(request.timezone())) {
			try {
				ZoneId.of(request.timezone().trim());
			}
			catch (DateTimeException ex) {
				throw new BadRequestException("INVALID_TIMEZONE",
						"Not a known IANA time zone id.");
			}
		}

		// A client that loads the profile and sends it back (PATCH replaces) also sends
		// the default URL; storing it would freeze today's default forever.
		String avatarUrl = trimToNull(request.avatarUrl());
		if (User.DEFAULT_AVATAR_URL.equals(avatarUrl)) {
			avatarUrl = null;
		}
		// An uploaded picture is set by uploading it, never by naming its file. Otherwise
		// anyone could point their profile at another member's file, and removing "their"
		// avatar would then delete it. Sending back your own current value is fine.
		if (avatarUrl != null && avatarUrl.startsWith(AvatarService.URL_PREFIX)
				&& !avatarUrl.equals(user.getAvatarUrl())) {
			throw new BadRequestException("INVALID_AVATAR_URL",
					"Upload a picture instead of naming a stored file.");
		}

		user.updateProfile(
				StringUtils.hasText(request.displayName()) ? request.displayName().trim() : null,
				trimToNull(request.firstName()),
				trimToNull(request.lastName()),
				trimToNull(request.bio()),
				avatarUrl,
				trimToNull(request.timezone()));
		return user;
	}

	/**
	 * Lowercases and trims, so the value matches V10's {@code CHECK (email = lower(email))} and
	 * {@code CHECK (username = lower(username))}.
	 */
	private String normalise(String value) {
		return value == null ? null : value.trim().toLowerCase(Locale.ROOT);
	}

	private String trimToNull(String value) {
		return StringUtils.hasText(value) ? value.trim() : null;
	}
}
