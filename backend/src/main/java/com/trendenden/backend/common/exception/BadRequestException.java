package com.trendenden.backend.common.exception;

import org.springframework.http.HttpStatus;

/** 400. */
public class BadRequestException extends ApiException {

	public BadRequestException(String code, String message) {
		super(HttpStatus.BAD_REQUEST, code, message);
	}
}
