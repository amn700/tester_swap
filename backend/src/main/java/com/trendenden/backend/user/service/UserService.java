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

		changeAvatar(user, request.avatarUrl());

		// A field left out (null) keeps its value; an empty one is cleared. The display
		// name is required, so an empty one is ignored.
		user.updateProfile(
				StringUtils.hasText(request.displayName()) ? request.displayName().trim() : null,
				merge(request.firstName(), user.getFirstName()),
				merge(request.lastName(), user.getLastName()),
				merge(request.bio(), user.getBio()),
				merge(request.timezone(), user.getTimezone()));
		return user;
	}

	/**
	 * Lowercases and trims, so the value matches V10's {@code CHECK (email = lower(email))} and
	 * {@code CHECK (username = lower(username))}.
	 */
	private String normalise(String value) {
		return value == null ? null : value.trim().toLowerCase(Locale.ROOT);
	}

	/** The value to store: the current one when the field was left out. */
	private String merge(String requested, String current) {
		return requested == null ? current : trimToNull(requested);
	}

	/**
	 * A picture is set by uploading it, never by sending a URL: a free URL could point at
	 * another member's file, at an outside site or at a script. The only values accepted are
	 * the current one (a client that sends the profile back) and the default, which drops a
	 * provider picture.
	 */
	private void changeAvatar(User user, String requested) {
		if (requested == null || requested.trim().equals(user.getAvatarUrl())) {
			return;
		}
		boolean wantsDefault = requested.isBlank()
				|| User.DEFAULT_AVATAR_URL.equals(requested.trim());
		boolean hasUploadedFile = user.getAvatarUrl().startsWith(AvatarService.URL_PREFIX)
				&& !User.DEFAULT_AVATAR_URL.equals(user.getAvatarUrl());
		if (!wantsDefault || hasUploadedFile) {
			throw new BadRequestException("INVALID_AVATAR_URL",
					"Upload a picture, or remove it, instead of sending a URL.");
		}
		user.changeAvatarUrl(null);
	}

	private String trimToNull(String value) {
		return StringUtils.hasText(value) ? value.trim() : null;
	}
}
