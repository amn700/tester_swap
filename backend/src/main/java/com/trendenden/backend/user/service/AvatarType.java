package com.trendenden.backend.user.service;

import java.util.Arrays;
import java.util.Optional;

/** The image formats accepted as an avatar, recognised from their first bytes. */
public enum AvatarType {

	JPEG("jpg", "image/jpeg"),
	PNG("png", "image/png"),
	WEBP("webp", "image/webp");

	private static final byte[] JPEG_MAGIC = { (byte) 0xFF, (byte) 0xD8, (byte) 0xFF };
	private static final byte[] PNG_MAGIC = { (byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n' };

	private final String extension;
	private final String contentType;

	AvatarType(String extension, String contentType) {
		this.extension = extension;
		this.contentType = contentType;
	}

	public String extension() {
		return extension;
	}

	public String contentType() {
		return contentType;
	}

	/** Recognises the format from the file's first bytes, or empty if it is none of the three. */
	public static Optional<AvatarType> detect(byte[] bytes) {
		if (startsWith(bytes, JPEG_MAGIC)) {
			return Optional.of(JPEG);
		}
		if (startsWith(bytes, PNG_MAGIC)) {
			return Optional.of(PNG);
		}
		// WebP is a RIFF container: "RIFF", four bytes of length, then "WEBP".
		if (bytes.length >= 12 && bytes[0] == 'R' && bytes[1] == 'I' && bytes[2] == 'F'
				&& bytes[3] == 'F' && bytes[8] == 'W' && bytes[9] == 'E' && bytes[10] == 'B'
				&& bytes[11] == 'P') {
			return Optional.of(WEBP);
		}
		return Optional.empty();
	}

	/** The type a stored file was saved as, from the extension this class gave it. */
	public static Optional<AvatarType> fromFileName(String fileName) {
		return Arrays.stream(values())
				.filter(type -> fileName.endsWith("." + type.extension))
				.findFirst();
	}

	private static boolean startsWith(byte[] bytes, byte[] prefix) {
		if (bytes.length < prefix.length) {
			return false;
		}
		for (int i = 0; i < prefix.length; i++) {
			if (bytes[i] != prefix[i]) {
				return false;
			}
		}
		return true;
	}
}
