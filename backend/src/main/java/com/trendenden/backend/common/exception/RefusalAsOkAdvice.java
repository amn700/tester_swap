package com.trendenden.backend.common.exception;

import java.util.Map;

import org.springframework.core.MethodParameter;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.server.ServerHttpRequest;
import org.springframework.http.server.ServerHttpResponse;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyAdvice;

/**
 * A browser logs every 4xx as a console error. A client that sends {@code X-Refusal-As-Ok: true}
 * gets a refusal as 200 {@code {"refused": error}} instead; the real status stays in the body.
 */
@RestControllerAdvice
public class RefusalAsOkAdvice implements ResponseBodyAdvice<Object> {

	public static final String HEADER = "X-Refusal-As-Ok";

	@Override
	public boolean supports(MethodParameter returnType,
			Class<? extends HttpMessageConverter<?>> converterType) {
		return true;
	}

	@Override
	public Object beforeBodyWrite(Object body, MethodParameter returnType, MediaType contentType,
			Class<? extends HttpMessageConverter<?>> converterType,
			ServerHttpRequest request, ServerHttpResponse response) {
		boolean asked = "true".equalsIgnoreCase(request.getHeaders().getFirst(HEADER));
		if (asked && body instanceof ErrorResponse error
				&& HttpStatus.valueOf(error.status()).is4xxClientError()) {
			response.setStatusCode(HttpStatus.OK);
			return Map.of("refused", error);
		}
		return body;
	}
}
