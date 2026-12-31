package com.trendenden.backend.user.controller;

import com.trendenden.backend.common.security.Role;
import com.trendenden.backend.user.dto.AdminUserDetail;
import com.trendenden.backend.user.dto.AdminUserRow;
import com.trendenden.backend.user.dto.ChangeRoleRequest;
import com.trendenden.backend.user.dto.UpdateProfileRequest;
import com.trendenden.backend.user.dto.UserStatsResponse;
import com.trendenden.backend.user.service.AdminUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PagedModel;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** The account endpoints of the admin area. */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

	/** Allow-list for the {@code sort} parameter. */
	private static final List<String> SORTABLE =
			List.of("createdAt", "username", "displayName", "email", "role", "lastSeen");

	private static final int MAX_PAGE_SIZE = 100;

	private final AdminUserService adminUserService;

	@GetMapping
	@PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
	public PagedModel<AdminUserRow> list(
			@RequestParam(required = false) String q,
			@RequestParam(required = false) Role role,
			@RequestParam(required = false) AdminUserRow.AccountStatus status,
			@RequestParam(defaultValue = "0") int page,
			@RequestParam(defaultValue = "20") int size,
			@RequestParam(defaultValue = "createdAt") String sort,
			@RequestParam(defaultValue = "desc") String direction) {

		String property = SORTABLE.contains(sort) ? sort : "createdAt";
		Sort.Direction order = "asc".equalsIgnoreCase(direction)
				? Sort.Direction.ASC
				: Sort.Direction.DESC;

		PageRequest request = PageRequest.of(
				Math.max(page, 0),
				Math.clamp(size, 1, MAX_PAGE_SIZE),
				Sort.by(order, property));

		// PagedModel gives the site-wide paged shape (content + page{...}), the same one
		// Discover returns, instead of Spring's internal Page structure.
		return new PagedModel<>(adminUserService.list(q, role, status, request));
	}

	@GetMapping("/{id}")
	@PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
	public AdminUserDetail byId(@PathVariable UUID id) {
		return adminUserService.get(id);
	}

	@PatchMapping("/{id}")
	@PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
	public AdminUserDetail update(@PathVariable UUID id,
			@Valid @RequestBody UpdateProfileRequest request) {
		return adminUserService.updateProfile(id, request);
	}

	@PatchMapping("/{id}/role")
	@PreAuthorize("hasRole('ADMIN')")
	public AdminUserDetail changeRole(@PathVariable UUID id,
			@Valid @RequestBody ChangeRoleRequest request) {
		return adminUserService.changeRole(id, request);
	}

	@PostMapping("/{id}/suspend")
	@PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
	public AdminUserDetail suspend(@PathVariable UUID id) {
		return adminUserService.suspend(id);
	}

	@PostMapping("/{id}/reactivate")
	@PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
	public AdminUserDetail reactivate(@PathVariable UUID id) {
		return adminUserService.reactivate(id);
	}

	@DeleteMapping("/{id}")
	@PreAuthorize("hasRole('ADMIN')")
	public ResponseEntity<Void> delete(@PathVariable UUID id) {
		adminUserService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
