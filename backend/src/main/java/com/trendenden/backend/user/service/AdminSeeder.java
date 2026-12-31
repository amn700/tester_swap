package com.trendenden.backend.user.service;

import com.trendenden.backend.common.security.Role;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.util.Optional;

/** Creates the first administrator at startup, if there is none. */
@Component
public class AdminSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

	/** Mirrors RegisterRequest: below this, bcrypt is being asked to protect nothing. */
	private static final int MIN_PASSWORD_LENGTH = 8;

	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;
	private final String email;
	private final String password;
	private final String username;

	public AdminSeeder(UserRepository userRepository, PasswordEncoder passwordEncoder,
			@Value("${app.admin.email:}") String email,
			@Value("${app.admin.password:}") String password,
			@Value("${app.admin.username:admin}") String username) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
		this.email = email;
		this.password = password;
		this.username = username;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (email.isBlank() || password.isBlank()) {
			log.info("No app.admin.email/password set, so no administrator was seeded");
			return;
		}
		if (password.length() < MIN_PASSWORD_LENGTH) {
			// Loud, because a silently skipped seed looks exactly like a working one
			// until the first login attempt fails.
			throw new IllegalStateException(
					"app.admin.password must be at least " + MIN_PASSWORD_LENGTH
							+ " characters, got " + password.length());
		}
		if (userRepository.existsByRole(Role.ADMIN)) {
			return;
		}

		String normalisedEmail = email.trim().toLowerCase(Locale.ROOT);
		String normalisedUsername = username.trim().toLowerCase(Locale.ROOT);

		// An account may already exist with this address from a normal signup: promote
		// it rather than failing on the unique index.
		Optional<User> existing = userRepository.findByEmail(normalisedEmail);
		if (existing.isPresent()) {
			User user = existing.get();
			user.changeRole(Role.ADMIN);
			log.warn("Promoted the existing account {} to ADMIN", user.getId());
			return;
		}

		if (userRepository.existsByUsername(normalisedUsername)) {
			throw new IllegalStateException(
					"app.admin.username '" + normalisedUsername + "' is already taken");
		}

		User admin = User.createLocal(normalisedUsername, normalisedEmail,
				normalisedUsername, passwordEncoder.encode(password));
		admin.changeRole(Role.ADMIN);
		admin.markEmailVerified();
		userRepository.save(admin);

		// The id, never the credentials.
		log.warn("Seeded the first administrator: {}", admin.getId());
	}
}
