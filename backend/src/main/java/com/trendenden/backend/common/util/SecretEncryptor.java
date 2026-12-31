package com.trendenden.backend.common.util;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.encrypt.AesBytesEncryptor;
import org.springframework.security.crypto.encrypt.AesBytesEncryptor.CipherAlgorithm;
import org.springframework.security.crypto.keygen.KeyGenerators;
import org.springframework.stereotype.Component;

import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

/**
 * Encrypts the one secret the database has to be able to give back: {@code
 * users.two_factor_secret}.
 */
@Component
public class SecretEncryptor {

	private static final int KEY_BYTES = 32;

	/** The usual size for GCM, and the one already used by the values in the database. */
	private static final int IV_BYTES = 12;

	private final AesBytesEncryptor aes;

	public SecretEncryptor(@Value("${app.security.encryption-key}") String base64Key) {
		if (base64Key == null || base64Key.isBlank()) {
			throw new IllegalStateException("APP_ENCRYPTION_KEY is not set. It has no default on "
					+ "purpose; copy .env.example to .env for local development.");
		}
		byte[] key;
		try {
			key = Base64.getDecoder().decode(base64Key.trim());
		}
		catch (IllegalArgumentException ex) {
			throw new IllegalStateException(
					"app.security.encryption-key must be base64-encoded", ex);
		}
		// Refusing at startup beats discovering a short key when the first user enrols.
		if (key.length != KEY_BYTES) {
			throw new IllegalStateException("app.security.encryption-key must decode to "
					+ KEY_BYTES + " bytes for AES-256, got " + key.length);
		}
		this.aes = new AesBytesEncryptor(new SecretKeySpec(key, "AES"),
				KeyGenerators.secureRandom(IV_BYTES), CipherAlgorithm.GCM);
	}

	public String encrypt(String plaintext) {
		return Base64.getEncoder().encodeToString(
				aes.encrypt(plaintext.getBytes(StandardCharsets.UTF_8)));
	}

	public String decrypt(String stored) {
		try {
			return new String(aes.decrypt(Base64.getDecoder().decode(stored)),
					StandardCharsets.UTF_8);
		}
		catch (RuntimeException ex) {
			throw new IllegalStateException("Failed to decrypt secret", ex);
		}
	}
}
