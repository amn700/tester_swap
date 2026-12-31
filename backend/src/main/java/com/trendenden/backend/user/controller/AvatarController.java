package com.trendenden.backend.user.controller;

import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.common.security.CurrentUser;
import com.trendenden.backend.user.dto.UserResponse;
import com.trendenden.backend.user.service.AvatarService;
import com.trendenden.backend.user.service.AvatarStorage;
import com.trendenden.backend.user.service.AvatarType;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.nio.file.Path;
import java.time.Duration;

/** Avatar upload for the signed-in user, and the public URLs the pictures are served from. */
@RestController
@RequiredArgsConstructor
public class AvatarController {

	private static final String DEFAULT_FILE = "default.svg";

	/** Served images can never run anything: no script, no style, no frame. */
	private static final String LOCKED_DOWN_CSP = "default-src 'none'; style-src 'unsafe-inline'; sandbox";

	private final AvatarService avatarService;
	private final AvatarStorage storage;
	private final CurrentUser currentUser;

	@PostMapping(path = "/api/users/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@Operation(summary = "Upload my avatar (JPEG, PNG or WebP, 2 MB max)")
	public UserResponse upload(@RequestParam("file") MultipartFile file) {
		return UserResponse.from(avatarService.upload(currentUser.currentUserId(), file));
	}

	@DeleteMapping("/api/users/me/avatar")
	@Operation(summary = "Remove my avatar and go back to the default picture")
	public UserResponse remove() {
		return UserResponse.from(avatarService.remove(currentUser.currentUserId()));
	}

	@GetMapping("/api/avatars/{fileName}")
	@SecurityRequirements
	@Operation(summary = "An avatar image (public)")
	public ResponseEntity<Resource> avatar(@PathVariable String fileName) {
		if (DEFAULT_FILE.equals(fileName)) {
			return ResponseEntity.ok()
					.contentType(MediaType.valueOf("image/svg+xml"))
					.cacheControl(CacheControl.maxAge(Duration.ofDays(1)).cachePublic())
					.header("Content-Security-Policy", LOCKED_DOWN_CSP)
					.body(new ClassPathResource("avatars/" + DEFAULT_FILE));
		}

		Path file = storage.find(fileName).orElseThrow(
				() -> new NotFoundException("AVATAR_NOT_FOUND", "No such avatar."));
		AvatarType type = AvatarType.fromFileName(fileName).orElseThrow();

		return ResponseEntity.ok()
				// The type is the one detected at upload, never what the client claimed.
				.contentType(MediaType.parseMediaType(type.contentType()))
				// A new upload gets a new random name, so a given URL never changes
				// content and browsers may keep it for a year.
				.cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
				.header("Content-Security-Policy", LOCKED_DOWN_CSP)
				.body(new FileSystemResource(file));
	}
}
