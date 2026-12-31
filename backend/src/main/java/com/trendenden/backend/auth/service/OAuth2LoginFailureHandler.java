package com.trendenden.backend.auth.service;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

/**
 * Runs when the provider step did not end in an authenticated user: the user pressed "Cancel" on
 * the consent screen, or the provider answered with an error.
 */
@Component
public class OAuth2LoginFailureHandler implements AuthenticationFailureHandler {

	/** The user declined on the provider's consent screen. */
	static final String CANCELLED = "OAUTH_CANCELLED";

	/** Anything else that went wrong between the provider and us. */
	static final String FAILED = "OAUTH_FAILED";

	private static final Logger log = LoggerFactory.getLogger(OAuth2LoginFailureHandler.class);

	private final String frontendRedirectUri;

	public OAuth2LoginFailureHandler(
			@Value("${app.oauth2.success-redirect-uri}") String frontendRedirectUri) {
		this.frontendRedirectUri = frontendRedirectUri;
	}

	@Override
	public void onAuthenticationFailure(HttpServletRequest request,
			HttpServletResponse response, AuthenticationException exception) throws IOException {
		String providerCode = exception instanceof OAuth2AuthenticationException oauth
				? oauth.getError().getErrorCode()
				: null;
		// Only our own two codes reach the frontend: the provider's text is not ours to
		// pass along in a URL.
		String code = OAuth2ErrorCodes.ACCESS_DENIED.equals(providerCode) ? CANCELLED : FAILED;
		if (FAILED.equals(code)) {
			log.warn("Provider sign-in failed ({}): {}", providerCode, exception.getMessage());
		}
		response.sendRedirect(UriComponentsBuilder.fromUriString(frontendRedirectUri)
				.queryParam("error", code)
				.build()
				.toUriString());
	}
}
