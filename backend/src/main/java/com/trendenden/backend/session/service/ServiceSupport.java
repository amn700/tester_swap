package com.trendenden.backend.session.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** Shared helpers for the services. */
public final class ServiceSupport {

	static final int MAX_PAGE_SIZE = 50;

	private ServiceSupport() { // static methods only
	}

	/** Did this database constraint cause the error? */
	static boolean violated(DataIntegrityViolationException e, String constraint) {
		Throwable cause = e.getMostSpecificCause(); // the original database error
		return cause.getMessage() != null && cause.getMessage().contains(constraint);
	}

	/** Builds a page request with safe limits. */
	public static Pageable page(int page, int size, Sort sort) {
		int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
		return PageRequest.of(Math.max(page, 0), safeSize, sort);
	}
}
