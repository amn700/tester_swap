package com.trendenden.backend.auth.dto;

import com.trendenden.backend.common.validation.MaxBytes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * The current password is required even though the caller is signed in: a stolen access token alone
 * must not be enough to lock the real owner out.
 */
public record ChangePasswordRequest(

		@NotBlank
		String currentPassword,

		// Same bounds as RegisterRequest: 72 bytes is BCrypt's limit.
		@NotBlank
		@Size(min = 8)
		@MaxBytes(72)
		String newPassword
) {
}
