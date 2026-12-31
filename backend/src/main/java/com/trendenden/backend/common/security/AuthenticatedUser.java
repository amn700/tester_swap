package com.trendenden.backend.common.security;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.security.Principal;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

/** The caller, as resolved from a verified token. */
public record AuthenticatedUser(UUID id, String username, Role role) implements Principal {

	/**
	 * The id, not the username: this is the key Spring uses to route a per-user destination, and a
	 * username is a display value that could be allowed to change while an id never does.
	 */
	@Override
	public String getName() {
		return id.toString();
	}

	/** Authorities for this user, in the form Spring Security expects. */
	public Collection<? extends GrantedAuthority> authorities() {
		return List.of(new SimpleGrantedAuthority("ROLE_" + role.name()));
	}
}
