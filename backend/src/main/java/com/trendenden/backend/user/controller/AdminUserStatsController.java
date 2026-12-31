package com.trendenden.backend.user.controller;

import com.trendenden.backend.user.dto.UserStatsResponse;
import com.trendenden.backend.user.service.AdminUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The account counters behind the admin overview page. */
@RestController
@RequestMapping("/api/admin/stats")
@RequiredArgsConstructor
public class AdminUserStatsController {

	private final AdminUserService adminUserService;

	/** The window is clamped to 1..90 days in the service. */
	@GetMapping("/users")
	@PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
	public UserStatsResponse users(@RequestParam(defaultValue = "7") int days) {
		return adminUserService.stats(days);
	}
}
