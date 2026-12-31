package com.trendenden.backend.session.controller;

import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.session.dto.ReportRequest;
import com.trendenden.backend.session.dto.ReportResponse;
import com.trendenden.backend.session.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Report endpoints. */
@RestController
@Tag(name = "Reports")
public class ReportController {

	private final ReportService reports;

	public ReportController(ReportService reports) {
		this.reports = reports;
	}

	@PostMapping("/api/bookings/{bookingId}/reports")
	@ResponseStatus(HttpStatus.CREATED)
	@Operation(summary = "Report the other side of one of my bookings, in plain text (once)")
	public ReportResponse write(@AuthenticationPrincipal AuthenticatedUser me, @PathVariable UUID bookingId,
			@RequestBody ReportRequest body) {
		return reports.write(me.id(), bookingId, body);
	}

	@GetMapping("/api/me/reported-bookings")
	@Operation(summary = "Ids of the bookings I already reported")
	public List<UUID> mine(@AuthenticationPrincipal AuthenticatedUser me) {
		return reports.reportedBy(me.id());
	}

	@GetMapping("/api/admin/reports")
	@Operation(summary = "Every report, newest first (paged; ADMIN and MODERATOR)")
	public PagedModel<ReportResponse> all(@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size) {
		return new PagedModel<>(reports.all(page, size));
	}
}
