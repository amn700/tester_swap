package com.trendenden.backend.auth.controller;

import com.trendenden.backend.auth.dto.ChangePasswordRequest;
import com.trendenden.backend.auth.service.PasswordService;
import com.trendenden.backend.common.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Under {@code /api/account}, like 2FA management, because {@code /api/auth/**} is open without a
 * token and this must not be.
 */
@RestController
@RequestMapping("/api/account/password")
@RequiredArgsConstructor
public class PasswordController {

	private final PasswordService passwordService;
	private final CurrentUser currentUser;

	@PostMapping
	@Operation(summary = "Change your password, re-confirming the current one; ends every session")
	public ResponseEntity<Void> change(@Valid @RequestBody ChangePasswordRequest request) {
		passwordService.change(currentUser.currentUserId(), request);
		return ResponseEntity.noContent().build();
	}
}
