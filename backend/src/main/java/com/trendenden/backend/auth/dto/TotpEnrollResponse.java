package com.trendenden.backend.auth.dto;

/** Returned once, when enrolment starts. */
public record TotpEnrollResponse(String secret, String otpAuthUri) {
}
