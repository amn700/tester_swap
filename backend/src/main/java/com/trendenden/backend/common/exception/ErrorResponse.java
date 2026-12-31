package com.trendenden.backend.common.exception;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.List;

/** The one and only error body the backend returns. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ErrorResponse(
		Instant timestamp,
		int status,
		String code,
		String message,
		String path,
		List<FieldError> fieldErrors,
		Object details // optional extra data for one error code, documented with that code
) {

	/** One invalid field. Only present on validation failures. */
	public record FieldError(String field, String message) {
	}

	public static ErrorResponse of(int status, String code, String message, String path) {
		return new ErrorResponse(Instant.now(), status, code, message, path, null, null);
	}

	public static ErrorResponse of(int status, String code, String message, String path,
			List<FieldError> fieldErrors) {
		return new ErrorResponse(Instant.now(), status, code, message, path, fieldErrors, null);
	}

	/** The same error with {@code details} added (null leaves it out of the JSON). */
	public ErrorResponse withDetails(Object details) {
		return new ErrorResponse(timestamp, status, code, message, path, fieldErrors, details);
	}
}
