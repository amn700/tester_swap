package com.trendenden.backend.user.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

/** Uploaded avatars on disk, in {@code app.avatars.dir}. */
@Component
public class AvatarStorage {

	private static final Logger log = LoggerFactory.getLogger(AvatarStorage.class);

	private static final Pattern FILE_NAME = Pattern.compile("^[0-9a-f]{32}\\.(jpg|png|webp)$");

	private final Path directory;

	public AvatarStorage(@Value("${app.avatars.dir}") String directory) {
		this.directory = Path.of(directory).toAbsolutePath().normalize();
		try {
			// At startup rather than on the first upload: a read-only or missing volume
			// should stop the boot, not turn the first upload into a 500.
			Files.createDirectories(this.directory);
		}
		catch (IOException ex) {
			throw new IllegalStateException("Cannot create the avatar directory " + this.directory, ex);
		}
	}

	/** Writes the bytes under a fresh random name and returns that name. */
	public String save(byte[] bytes, AvatarType type) {
		String name = UUID.randomUUID().toString().replace("-", "") + "." + type.extension();
		try {
			// Written to a temporary file and then moved, so a reader never sees half an
			// image if the write is interrupted.
			Path temporary = Files.createTempFile(directory, "upload-", ".tmp");
			Files.write(temporary, bytes);
			Files.move(temporary, directory.resolve(name), StandardCopyOption.ATOMIC_MOVE);
			return name;
		}
		catch (IOException ex) {
			throw new UncheckedIOException("Could not store an avatar", ex);
		}
	}

	/** The stored file with that name, or empty if the name is not one this class makes. */
	public Optional<Path> find(String name) {
		if (name == null || !FILE_NAME.matcher(name).matches()) {
			return Optional.empty();
		}
		Path file = directory.resolve(name);
		return Files.isRegularFile(file) ? Optional.of(file) : Optional.empty();
	}

	/** Best effort: a file left behind costs disk space, not correctness. */
	public void delete(String name) {
		if (name == null || !FILE_NAME.matcher(name).matches()) {
			return;
		}
		try {
			Files.deleteIfExists(directory.resolve(name));
		}
		catch (IOException ex) {
			log.warn("Could not delete avatar {}", name, ex);
		}
	}
}
