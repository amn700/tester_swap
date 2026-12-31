package com.trendenden.backend.session.service;

import com.trendenden.backend.session.dto.CategoryStats;
import com.trendenden.backend.session.dto.SessionStats;
import com.trendenden.backend.session.entity.BookingStatus;
import com.trendenden.backend.session.entity.LessonCategory;
import com.trendenden.backend.session.repository.AdminStatsRepository;
import com.trendenden.backend.session.repository.CategoryCount;
import com.trendenden.backend.session.repository.DayCount;
import com.trendenden.backend.session.repository.StatusCount;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Builds the admin statistics and fills missing values with 0. */
@Service
@Transactional(readOnly = true)
public class AdminStatsService {

	static final int MAX_DAYS = 90; // max days in the chart

	private final AdminStatsRepository stats;

	public AdminStatsService(AdminStatsRepository stats) {
		this.stats = stats;
	}

	/** Session counts and a daily chart. */
	public SessionStats sessions(int days) {
		int window = Math.clamp(days, 1, MAX_DAYS); // keep between 1 and 90
		Instant now = Instant.now();

		Map<BookingStatus, Long> byStatus = new EnumMap<>(BookingStatus.class); // count per status
		for (StatusCount row : stats.countByStatus()) {
			byStatus.put(row.status(), row.count());
		}
		long total = byStatus.values().stream().mapToLong(Long::longValue).sum();

		LocalDate today = LocalDate.now(ZoneOffset.UTC);
		LocalDate first = today.minusDays(window - 1); // first day of the chart
		Instant from = first.atStartOfDay(ZoneOffset.UTC).toInstant(); // midnight UTC
		Map<String, Long> booked = byDay(stats.bookedPerDay(from));
		Map<String, Long> completed = byDay(stats.completedPerDay(from));
		Map<String, Long> cancelled = byDay(stats.cancelledPerDay(from));

		List<SessionStats.Day> perDay = new ArrayList<>(window);
		for (LocalDate day = first; !day.isAfter(today); day = day.plusDays(1)) { // oldest first
			String key = day.toString(); // e.g. "2026-12-12"
			perDay.add(new SessionStats.Day(day, booked.getOrDefault(key, 0L),
					completed.getOrDefault(key, 0L), cancelled.getOrDefault(key, 0L)));
		}

		return new SessionStats(total,
				byStatus.getOrDefault(BookingStatus.REQUESTED, 0L),
				byStatus.getOrDefault(BookingStatus.CONFIRMED, 0L),
				byStatus.getOrDefault(BookingStatus.COMPLETED, 0L),
				byStatus.getOrDefault(BookingStatus.CANCELLED, 0L),
				stats.countLive(now), stats.countUpcoming(now), window, perDay, now);
	}

	/** Statistics of every category, most booked first. */
	public List<CategoryStats> categories() {
		Map<LessonCategory, Long> lessons = byCategory(stats.activeLessonsPerCategory());
		Map<LessonCategory, Long> teachers = byCategory(stats.teachersPerCategory());
		Map<LessonCategory, Long> bookings = byCategory(stats.bookingsPerCategory());

		List<CategoryStats> rows = new ArrayList<>();
		for (LessonCategory category : LessonCategory.values()) { // include empty ones
			rows.add(new CategoryStats(category, lessons.getOrDefault(category, 0L),
					teachers.getOrDefault(category, 0L), bookings.getOrDefault(category, 0L)));
		}
		// Most booked first, then most lessons
		rows.sort(Comparator.comparingLong(CategoryStats::bookings)
				.thenComparingLong(CategoryStats::activeLessons).reversed());
		return rows;
	}

	private static Map<String, Long> byDay(List<DayCount> rows) {
		Map<String, Long> map = new HashMap<>();
		for (DayCount row : rows) {
			map.put(row.getDay(), row.getCount());
		}
		return map;
	}

	private static Map<LessonCategory, Long> byCategory(List<CategoryCount> rows) {
		Map<LessonCategory, Long> map = new EnumMap<>(LessonCategory.class);
		for (CategoryCount row : rows) {
			map.put(row.category(), row.count());
		}
		return map;
	}
}
