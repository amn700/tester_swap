package com.trendenden.backend.user.entity;

import com.trendenden.backend.common.security.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

/** Maps the {@code users} table from V10. */
@Entity
@Table(name = "users")
@Getter
public class User {

	@Id
	// Generated in Java, so the id is known before the INSERT and can be used to build the
	// response or link rows in the same transaction. The DEFAULT in V10 stays as a safety
	// net for hand-written SQL.
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "first_name", length = 50)
	private String firstName;

	@Column(name = "last_name", length = 50)
	private String lastName;

	@Column(nullable = false, unique = true, length = 50)
	private String username;

	@Column(name = "display_name", nullable = false, length = 255)
	private String displayName;

	@Column(nullable = false, unique = true, length = 255)
	private String email;

	/** BCrypt output. Null for accounts that only ever signed in through a provider. */
	@Column(name = "password_hash", length = 255)
	private String passwordHash;

	@Column(columnDefinition = "text")
	private String bio;

	/** Served by user/controller/AvatarController from the classpath. */
	public static final String DEFAULT_AVATAR_URL = "/api/avatars/default.svg";

	@Column(name = "avatar_url", length = 255)
	private String avatarUrl;

	@Column(length = 50)
	private String timezone;

	@Column(name = "email_verified", nullable = false)
	private boolean emailVerified;

	@Column(name = "two_factor_enabled", nullable = false)
	private boolean twoFactorEnabled;

	/** Ciphertext, never the raw TOTP secret. */
	@Column(name = "two_factor_secret", length = 255)
	private String twoFactorSecret;

	// STRING, never ORDINAL: ORDINAL stores 0/1, so reordering the enum would silently
	// relabel every existing row.
	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private Role role;

	@Column(name = "last_seen")
	private Instant lastSeen;

	/** NULL means active. A timestamp keeps when the suspension happened, for the audit. */
	@Column(name = "suspended_at")
	private Instant suspendedAt;

	@CreationTimestamp
	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant createdAt;

	// V10's DEFAULT now() only fires on INSERT, so the refresh has to happen here.
	@UpdateTimestamp
	@Column(name = "updated_at", nullable = false)
	private Instant updatedAt;

	/** Required by JPA. */
	protected User() {
	}

	private User(String username, String email, String displayName, String passwordHash) {
		this.username = username;
		this.email = email;
		this.displayName = displayName;
		this.passwordHash = passwordHash;
		this.role = Role.USER;
	}

	/** Email and password signup. Values must already be normalised by the service. */
	public static User createLocal(String username, String email, String displayName,
			String passwordHash) {
		return new User(username, email, displayName, passwordHash);
	}

	/** Signup through Google or GitHub. */
	public static User createFromProvider(String username, String email, String displayName) {
		User user = new User(username, email, displayName, null);
		user.emailVerified = true;
		return user;
	}

	public void updateProfile(String displayName, String firstName, String lastName,
			String bio, String avatarUrl, String timezone) {
		if (displayName != null) {
			this.displayName = displayName;
		}
		this.firstName = firstName;
		this.lastName = lastName;
		this.bio = bio;
		this.avatarUrl = avatarUrl;
		this.timezone = timezone;
	}

	/** Sets a new BCrypt hash. The caller must already have checked the current password. */
	public void changePasswordHash(String passwordHash) {
		if (passwordHash == null || passwordHash.isBlank()) {
			throw new IllegalArgumentException("A password change needs a hash");
		}
		this.passwordHash = passwordHash;
	}

	/** Keeps flag and secret in step, mirroring {@code chk_users_2fa_secret_present}. */
	public void enableTwoFactor(String encryptedSecret) {
		if (encryptedSecret == null || encryptedSecret.isBlank()) {
			throw new IllegalArgumentException("Cannot enable 2FA without a secret");
		}
		this.twoFactorSecret = encryptedSecret;
		this.twoFactorEnabled = true;
	}

	/** Clears the flag before the secret, so the pair is never flag-on/secret-null. */
	public void disableTwoFactor() {
		this.twoFactorEnabled = false;
		this.twoFactorSecret = null;
	}

	/** Secret stored but not yet confirmed by a valid code, so the flag stays off. */
	public void stageTwoFactorSecret(String encryptedSecret) {
		this.twoFactorSecret = encryptedSecret;
		this.twoFactorEnabled = false;
	}

	/** Changes the account role. */
	public void changeRole(Role role) {
		this.role = role;
	}

	public void markEmailVerified() {
		this.emailVerified = true;
	}

	/** Suspends the account. */
	public void suspend(Instant at) {
		if (at == null) {
			throw new IllegalArgumentException("A suspension needs the instant it happened");
		}
		this.suspendedAt = at;
	}

	public void reactivate() {
		this.suspendedAt = null;
	}

	public void touchLastSeen(Instant at) {
		this.lastSeen = at;
	}

	/**
	 * Never null: a user who has not uploaded a picture gets the default one, so no client ever has
	 * to handle a missing image.
	 */
	public String getAvatarUrl() {
		return avatarUrl != null ? avatarUrl : DEFAULT_AVATAR_URL;
	}

	/** Null means "no picture of their own", which reads back as the default. */
	public void changeAvatarUrl(String avatarUrl) {
		this.avatarUrl = avatarUrl;
	}

	public boolean isSuspended() {
		return suspendedAt != null;
	}
}
