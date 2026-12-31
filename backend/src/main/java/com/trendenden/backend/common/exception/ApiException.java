package com.trendenden.backend.common.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** Base class for every error the backend raises on purpose. */
@Getter
public class ApiException extends RuntimeException {

	private final HttpStatus status;
	private final String code;
	private final Object details; // optional: serialised as "details" in the error body

	public ApiException(HttpStatus status, String code, String message) {
		this(status, code, message, (Object) null);
	}

	/** With {@code details}: extra data the frontend needs for this code (e.g. what conflicts). */
	public ApiException(HttpStatus status, String code, String message, Object details) {
		super(message);
		this.status = status;
		this.code = code;
		this.details = details;
	}

	public ApiException(HttpStatus status, String code, String message, Throwable cause) {
		super(message, cause);
		this.status = status;
		this.code = code;
		this.details = null;
	}
}
