package com.trendenden.backend.matching.controller;

import com.trendenden.backend.matching.dto.DiscoverCard;
import com.trendenden.backend.matching.dto.DiscoverQuery;
import com.trendenden.backend.matching.dto.DiscoverSort;
import com.trendenden.backend.matching.service.DiscoverService;
import com.trendenden.backend.session.entity.LessonCategory;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.web.PagedModel;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Public lesson search endpoint. */
@RestController
@Tag(name = "Discover")
public class DiscoverController {

	private final DiscoverService discover;

	public DiscoverController(DiscoverService discover) {
		this.discover = discover;
	}

	// All filters are optional
	@GetMapping("/api/lessons")
	@Operation(summary = "Search published lessons: text, category, video, available only, sort (public, paged)")
	public PagedModel<DiscoverCard> search(
			@RequestParam(required = false) String q,
			@RequestParam(required = false) LessonCategory category,
			@RequestParam(required = false) Boolean videoCall,
			@RequestParam(defaultValue = "false") boolean availableOnly,
			@RequestParam(defaultValue = "NEWEST") DiscoverSort sort,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size) {
		var query = new DiscoverQuery(q, category, videoCall, availableOnly, sort);
		return new PagedModel<>(discover.search(query, page, size));
	}
}
