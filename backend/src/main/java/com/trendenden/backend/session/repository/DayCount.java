package com.trendenden.backend.session.repository;

/** A count for one day. */
public interface DayCount {

	String getDay(); // e.g. "2026-12-12"

	long getCount();
}
