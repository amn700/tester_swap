package com.trendenden.backend.common.exception;

import org.springframework.http.HttpStatus;

/** 401. */
public class UnauthorizedException extends ApiException {

	public UnauthorizedException(String code, String message) {
		super(HttpStatus.UNAUTHORIZED, code, message);
	}
}
