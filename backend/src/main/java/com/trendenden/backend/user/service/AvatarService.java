package com.trendenden.backend.user.service;

import com.trendenden.backend.common.exception.ApiException;
import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.user.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.util.UUID;

/** Uploading and removing the signed-in user's avatar. */
@Service
@RequiredArgsConstructor
public class AvatarService {

	/** Also enforced earlier by spring.servlet.multipart.max-file-size. */
	static final long MAX_BYTES = 2L * 1024 * 1024;

	/** Uploaded files are served under this path by AvatarController. */
	public static final String URL_PREFIX = "/api/avatars/";

	private final UserService userService;
	private final AvatarStorage storage;

	@Transactional
	public User upload(UUID userId, MultipartFile file) {
		if (file == null || file.isEmpty()) {
			throw new BadRequestException("AVATAR_EMPTY", "Choose an image to upload.");
		}
		if (file.getSize() > MAX_BYTES) {
			throw new ApiException(HttpStatus.CONTENT_TOO_LARGE, "AVATAR_TOO_LARGE",
					"The image must be 2 MB or less.");
		}

		byte[] bytes;
		try {
			bytes = file.getBytes();
		}
		catch (IOException ex) {
			throw new UncheckedIOException("Could not read the uploaded avatar", ex);
		}
		AvatarType type = AvatarType.detect(bytes).orElseThrow(() -> new ApiException(
				HttpStatus.UNSUPPORTED_MEDIA_TYPE, "AVATAR_UNSUPPORTED_TYPE",
				"Only JPEG, PNG or WebP images are accepted."));

		User user = userService.getById(userId);
		String previous = uploadedFileName(user);
		user.changeAvatarUrl(URL_PREFIX + storage.save(bytes, type));
		deleteAfterCommit(previous);
		return user;
	}

	/** Back to the default picture. */
	@Transactional
	public User remove(UUID userId) {
		User user = userService.getById(userId);
		String previous = uploadedFileName(user);
		user.changeAvatarUrl(null);
		deleteAfterCommit(previous);
		return user;
	}

	/** The account is being deleted: its picture file goes once that delete is committed. */
	public void forgetPicture(User user) {
		deleteAfterCommit(uploadedFileName(user));
	}

	/** The stored file behind the current avatar, or null for the default or an external URL. */
	private static String uploadedFileName(User user) {
		String url = user.getAvatarUrl();
		return url != null && url.startsWith(URL_PREFIX) ? url.substring(URL_PREFIX.length()) : null;
	}

	/** The old file goes only once the new URL is committed. */
	private void deleteAfterCommit(String fileName) {
		if (fileName == null) {
			return;
		}
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCommit() {
				storage.delete(fileName);
			}
		});
	}
}
