package com.trendenden.backend.common.exception;

import org.springframework.http.HttpStatus;

/** 403. */
public class ForbiddenException extends ApiException {

	public ForbiddenException(String code, String message) {
		super(HttpStatus.FORBIDDEN, code, message);
	}
}
