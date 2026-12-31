package com.trendenden.backend.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** Turning 2FA on starts with the password, so a stolen access token cannot do it. */
public record TotpEnrollRequest(@NotBlank String password) {
}
