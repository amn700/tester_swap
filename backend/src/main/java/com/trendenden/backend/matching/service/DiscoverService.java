package com.trendenden.backend.matching.service;

import com.trendenden.backend.common.exception.BadRequestException;
import com.trendenden.backend.matching.dto.DiscoverCard;
import com.trendenden.backend.matching.dto.DiscoverQuery;
import com.trendenden.backend.matching.dto.TeacherRating;
import com.trendenden.backend.matching.repository.DiscoverRepository;
import com.trendenden.backend.session.entity.AvailabilitySlot;
import com.trendenden.backend.session.entity.Lesson;
import com.trendenden.backend.session.service.ServiceSupport;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Searches, filters and sorts active lessons. */
@Service
@Transactional(readOnly = true)
public class DiscoverService {

	static final int MAX_QUERY_LENGTH = 100;

	private final DiscoverRepository discover;

	public DiscoverService(DiscoverRepository discover) {
		this.discover = discover;
	}

	public Page<DiscoverCard> search(DiscoverQuery query, int page, int size) {
		Instant now = Instant.now(); // same time for all queries
		String pattern = likePattern(query.q());
		boolean availableOnly = query.availableOnly();
		Pageable pageable = ServiceSupport.page(page, size, Sort.unsorted()); // safe page limits

		Page<Lesson> lessons = switch (query.sort()) { // pick the sort order
			case NEWEST -> discover.searchNewest(pattern, query.category(), query.videoCall(), availableOnly, now, pageable);
			case SOONEST -> discover.searchSoonest(pattern, query.category(), query.videoCall(), availableOnly, now, pageable);
			case TOP_RATED -> discover.searchTopRated(pattern, query.category(), query.videoCall(), availableOnly, now, pageable);
		};
		if (lessons.isEmpty()) {
			return lessons.map(l -> null); // empty page
		}

		// Teachers on this page
		Set<UUID> teacherIds = lessons.stream().map(l -> l.getTeacher().getId()).collect(Collectors.toSet());
		// Next free slot and rating of each teacher
		Map<UUID, AvailabilitySlot> nextSlots = discover.findNextFreeSlots(teacherIds, now).stream()
				.collect(Collectors.toMap(s -> s.getTeacher().getId(), Function.identity()));
		Map<UUID, TeacherRating> ratings = discover.findTeachingRatings(teacherIds).stream()
				.collect(Collectors.toMap(TeacherRating::teacherId, Function.identity()));

		return lessons.map(l -> DiscoverCard.of(l,
				nextSlots.get(l.getTeacher().getId()), // null = no free slot
				ratings.get(l.getTeacher().getId()))); // null = no rating
	}

	/** Turns the search text into a LIKE pattern, null if empty. */
	static String likePattern(String q) {
		if (q == null || q.isBlank()) {
			return null;
		}
		String text = q.strip();
		if (text.length() > MAX_QUERY_LENGTH) {
			throw new BadRequestException("SEARCH_TOO_LONG",
					"Search text can't be longer than " + MAX_QUERY_LENGTH + " characters.");
		}
		String escaped = text.toLowerCase(Locale.ROOT)
				.replace("!", "!!") // escape special characters
				.replace("%", "!%")
				.replace("_", "!_");
		return "%" + escaped + "%";
	}
}
