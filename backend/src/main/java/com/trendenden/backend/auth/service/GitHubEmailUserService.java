package com.trendenden.backend.auth.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Loads the provider's user, and fills in the email GitHub leaves out. */
@Component
public class GitHubEmailUserService implements OAuth2UserService<OAuth2UserRequest, OAuth2User> {

	static final String EMAILS_URI = "https://api.github.com/user/emails";

	private static final String GITHUB = "github";
	private static final String EMAIL = "email";
	private static final String ID = "id";

	private static final ParameterizedTypeReference<List<Map<String, Object>>> EMAIL_LIST =
			new ParameterizedTypeReference<>() {
			};

	private final OAuth2UserService<OAuth2UserRequest, OAuth2User> delegate;
	private final RestClient restClient;

	@Autowired
	public GitHubEmailUserService() {
		this(new DefaultOAuth2UserService(), RestClient.create());
	}

	GitHubEmailUserService(OAuth2UserService<OAuth2UserRequest, OAuth2User> delegate,
			RestClient restClient) {
		this.delegate = delegate;
		this.restClient = restClient;
	}

	@Override
	public OAuth2User loadUser(OAuth2UserRequest request) throws OAuth2AuthenticationException {
		OAuth2User user = delegate.loadUser(request);
		if (!GITHUB.equals(request.getClientRegistration().getRegistrationId())
				|| hasText(user.getAttribute(EMAIL))) {
			return user;
		}
		Optional<String> email = verifiedEmail(request.getAccessToken().getTokenValue());
		if (email.isEmpty()) {
			// Left without an address; the success handler refuses the sign-in.
			return user;
		}
		Map<String, Object> attributes = new HashMap<>(user.getAttributes());
		attributes.put(EMAIL, email.get());
		return new DefaultOAuth2User(user.getAuthorities(), attributes, ID);
	}

	private Optional<String> verifiedEmail(String accessToken) {
		List<Map<String, Object>> emails;
		try {
			emails = restClient.get()
					.uri(EMAILS_URI)
					.header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
					.header(HttpHeaders.ACCEPT, "application/vnd.github+json")
					.retrieve()
					.body(EMAIL_LIST);
		}
		catch (RestClientException ex) {
			throw new OAuth2AuthenticationException(
					new OAuth2Error("github_email_lookup_failed"), ex);
		}
		return pickVerified(emails);
	}

	/** The primary address if it is verified, otherwise any verified one. */
	static Optional<String> pickVerified(List<Map<String, Object>> emails) {
		if (emails == null) {
			return Optional.empty();
		}
		List<Map<String, Object>> verified = emails.stream()
				.filter(entry -> Boolean.TRUE.equals(entry.get("verified")))
				.filter(entry -> hasText(entry.get(EMAIL)))
				.toList();
		return verified.stream()
				.filter(entry -> Boolean.TRUE.equals(entry.get("primary")))
				.findFirst()
				.or(() -> verified.stream().findFirst())
				.map(entry -> (String) entry.get(EMAIL));
	}

	private static boolean hasText(Object value) {
		return value instanceof String text && !text.isBlank();
	}
}
