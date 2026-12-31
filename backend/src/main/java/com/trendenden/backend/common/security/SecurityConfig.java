package com.trendenden.backend.common.security;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

/** The single place that decides who may reach which endpoint. */
@Configuration
@EnableWebSecurity
// Enables @PreAuthorize / @PostAuthorize on methods. Those denials are thrown inside the
// DispatcherServlet, so GlobalExceptionHandler's AccessDeniedException handler catches
// them; the chain-level ones below are caught by RestAuthErrorHandler instead.
@EnableMethodSecurity
public class SecurityConfig {

	@Bean
	public SecurityFilterChain securityFilterChain(HttpSecurity http,
			TokenParser tokenParser,
			ObjectProvider<ClientRegistrationRepository> clientRegistrations,
			ObjectProvider<AuthenticationSuccessHandler> oauthSuccessHandlers,
			ObjectProvider<AuthenticationFailureHandler> oauthFailureHandlers,
			ObjectProvider<OAuth2UserService<OAuth2UserRequest, OAuth2User>> oauthUserServices,
			RestAuthErrorHandler authErrorHandler,
			CorsConfigurationSource corsConfigurationSource) throws Exception {

		http
				.cors(cors -> cors.configurationSource(corsConfigurationSource))

				// CSRF defends cookie-based sessions, where the browser attaches credentials
				// automatically.
				.csrf(AbstractHttpConfigurer::disable)

				// No HttpSession at all: the token carries the identity. Without this
				// Spring would create a session per request and the backend would stop
				// being horizontally scalable.
				.sessionManagement(session ->
						session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

				.exceptionHandling(handling -> handling
						.authenticationEntryPoint(authErrorHandler)
						.accessDeniedHandler(authErrorHandler))

				.authorizeHttpRequests(requests -> requests
						// Login, refresh and the OAuth2 redirects have to be reachable
						// without a token, or nobody could ever obtain one.
						.requestMatchers("/api/auth/**").permitAll()
						.requestMatchers("/oauth2/**", "/login/oauth2/**").permitAll()

						// Registration only. Everything else under /api/users needs a token,
						// so this is scoped to POST on the exact path.
						.requestMatchers(HttpMethod.POST, "/api/users").permitAll()
						// Avatars are shown on public pages (lessons, Discover) and loaded
						// by <img> tags, which cannot send a token.
						.requestMatchers(HttpMethod.GET, "/api/avatars/*").permitAll()

						// Visitors browse the catalogue without an account: the lesson page,
						// Discover, a teacher's free slots and the reviews on a profile are all
						// readable anonymously.
						.requestMatchers(HttpMethod.GET, "/api/lessons/**").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/teachers/*/free-slots").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/users/*/reviews").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/users/*/rating").permitAll()

						// The signup form checks this before the user has a token.
						.requestMatchers(HttpMethod.GET, "/api/users/availability").permitAll()

						// The STOMP handshake.
						.requestMatchers("/ws/**").permitAll()

						// Liveness and the Prometheus scrape only. /actuator/** as a whole would
						// expose env, configprops and beans, which leak configuration and secrets.
						.requestMatchers("/actuator/health", "/actuator/prometheus").permitAll()

						// Both staff roles reach the admin area; who may do what inside it depends
						// on the HTTP method as much as the path, so the split lives in
						.requestMatchers("/api/admin/**").hasAnyRole("ADMIN", "MODERATOR")

						// Default deny. Any endpoint added later is protected unless
						// someone deliberately opens it above.
						.anyRequest().authenticated())

				.addFilterBefore(new JwtAuthenticationFilter(tokenParser),
						UsernamePasswordAuthenticationFilter.class)

				// Both would otherwise be auto-enabled by the security starter: form
				// login redirects API clients to an HTML page, and basic auth pops a
				// browser dialog. Neither belongs in a token API.
				.httpBasic(AbstractHttpConfigurer::disable)
				.formLogin(AbstractHttpConfigurer::disable);

		// Only wired when provider credentials are actually configured.
		ClientRegistrationRepository registrations = clientRegistrations.getIfAvailable();
		AuthenticationSuccessHandler successHandler = oauthSuccessHandlers.getIfAvailable();
		if (registrations != null && successHandler != null) {
			// A failed provider login must not fall through to Spring's HTML login page.
			// The auth feature sends the browser back to the frontend with an error code;
			// without that handler the answer is the usual JSON 401.
			AuthenticationFailureHandler failureHandler =
					oauthFailureHandlers.getIfAvailable(() -> authErrorHandler::commence);
			OAuth2UserService<OAuth2UserRequest, OAuth2User> userService =
					oauthUserServices.getIfAvailable();
			http.oauth2Login(login -> {
				login.clientRegistrationRepository(registrations)
						.successHandler(successHandler)
						.failureHandler(failureHandler);
				if (userService != null) {
					login.userInfoEndpoint(userInfo -> userInfo.userService(userService));
				}
			});
		}

		return http.build();
	}

	/**
	 * BCrypt generates a random salt per hash and stores it inside its own output ({@code
	 * $2a$10$<22-char salt><31-char hash>}), which is why V10 has no salt column.
	 */
	@Bean
	public PasswordEncoder passwordEncoder() {
		return new BCryptPasswordEncoder();
	}
}
