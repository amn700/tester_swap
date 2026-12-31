package com.trendenden.backend.auth.service;

import com.trendenden.backend.auth.dto.LoginResponse;
import com.trendenden.backend.auth.entity.OAuthProvider;
import com.trendenden.backend.common.exception.ForbiddenException;
import com.trendenden.backend.user.entity.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.client.authentication.OAuth2AuthenticationToken;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

/** Runs after a provider has authenticated the user, and converts that into our own tokens. */
@Component
public class OAuth2LoginSuccessHandler implements AuthenticationSuccessHandler {

	private static final Logger log =
			LoggerFactory.getLogger(OAuth2LoginSuccessHandler.class);

	private final OAuthAccountService oauthAccountService;
	private final AuthService authService;
	private final String frontendRedirectUri;

	public OAuth2LoginSuccessHandler(OAuthAccountService oauthAccountService,
			AuthService authService,
			@Value("${app.oauth2.success-redirect-uri}") String frontendRedirectUri) {
		this.oauthAccountService = oauthAccountService;
		this.authService = authService;
		this.frontendRedirectUri = frontendRedirectUri;
	}

	@Override
	public void onAuthenticationSuccess(HttpServletRequest request,
			HttpServletResponse response, Authentication authentication) throws IOException {

		if (!(authentication instanceof OAuth2AuthenticationToken token)) {
			response.sendError(HttpServletResponse.SC_UNAUTHORIZED);
			return;
		}

		OAuthProvider provider = OAuthProvider
				.fromRegistrationId(token.getAuthorizedClientRegistrationId())
				.orElse(null);
		if (provider == null) {
			log.warn("OAuth2 login from unknown registration '{}'",
					token.getAuthorizedClientRegistrationId());
			response.sendError(HttpServletResponse.SC_BAD_REQUEST);
			return;
		}

		OAuth2User principal = token.getPrincipal();
		String providerUserId = providerUserId(provider, principal);
		String email = attribute(principal, "email");

		// Without the address there is no safe way to decide whether this is a new account or an
		// existing one, so the login is refused rather than guessed.
		if (providerUserId == null || email == null) {
			log.warn("{} login was missing an id or email attribute", provider);
			redirect(response, "error", "OAUTH_EMAIL_MISSING");
			return;
		}

		User user = oauthAccountService.resolve(
				provider, providerUserId, email, displayName(provider, principal));

		try {
			LoginResponse login = authService.loginWithProvider(user.getId());
			if (login.twoFactorRequired()) {
				redirect(response, "challengeToken", login.challengeToken());
			}
			else {
				redirect(response, "refreshToken", login.refreshToken());
			}
		}
		catch (ForbiddenException refused) {
			// This is a page navigation, so a JSON 403 would be shown to the user as is.
			redirect(response, "error", refused.getCode());
		}
	}

	private void redirect(HttpServletResponse response, String name, String value)
			throws IOException {
		response.sendRedirect(UriComponentsBuilder.fromUriString(frontendRedirectUri)
				.queryParam(name, value)
				.build()
				.toUriString());
	}

	/** Google calls it {@code sub}; GitHub calls it {@code id} and sends it as a number. */
	private String providerUserId(OAuthProvider provider, OAuth2User principal) {
		String key = provider == OAuthProvider.GOOGLE ? "sub" : "id";
		Object value = principal.getAttribute(key);
		return value == null ? null : String.valueOf(value);
	}

	/**
	 * Both providers expose {@code name}, but GitHub leaves it null unless the user filled in their
	 * profile, so {@code login} is the fallback.
	 */
	private String displayName(OAuthProvider provider, OAuth2User principal) {
		String name = attribute(principal, "name");
		return name != null ? name : attribute(principal, "login");
	}

	private String attribute(OAuth2User principal, String key) {
		Object value = principal.getAttribute(key);
		return value instanceof String text && !text.isBlank() ? text : null;
	}
}
