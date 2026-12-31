package com.trendenden.backend.session.controller;

import com.trendenden.backend.session.dto.CategoryStats;
import com.trendenden.backend.session.dto.SessionStats;
import com.trendenden.backend.session.service.AdminStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** Session statistics for the admin dashboard. */
@RestController
@Tag(name = "Admin stats")
public class AdminStatsController {

	private final AdminStatsService stats;

	public AdminStatsController(AdminStatsService stats) {
		this.stats = stats;
	}

	@GetMapping("/api/admin/stats/sessions")
	@Operation(summary = "Booking counters and a per-day chart of the last `days` days (1-90)")
	public SessionStats sessions(@RequestParam(defaultValue = "7") int days) {
		return stats.sessions(days);
	}

	@GetMapping("/api/admin/stats/categories")
	@Operation(summary = "Published lessons, teachers and bookings for each of the 18 categories")
	public List<CategoryStats> categories() {
		return stats.categories();
	}
}
