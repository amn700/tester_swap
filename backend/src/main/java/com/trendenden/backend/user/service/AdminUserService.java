package com.trendenden.backend.user.service;

import com.trendenden.backend.common.exception.ConflictException;
import com.trendenden.backend.common.exception.ForbiddenException;
import com.trendenden.backend.common.exception.NotFoundException;
import com.trendenden.backend.common.security.AuthenticatedUser;
import com.trendenden.backend.common.security.CurrentUser;
import com.trendenden.backend.common.security.Role;
import com.trendenden.backend.common.security.SessionRevoker;
import com.trendenden.backend.user.dto.AdminUserDetail;
import com.trendenden.backend.user.dto.AdminUserRow;
import com.trendenden.backend.user.dto.ChangeRoleRequest;
import com.trendenden.backend.user.dto.UpdateProfileRequest;
import com.trendenden.backend.user.dto.UserStatsResponse;
import com.trendenden.backend.user.entity.User;
import com.trendenden.backend.user.event.UserSuspended;
import com.trendenden.backend.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

/**
 * The account half of the admin area: list, inspect, edit, re-role, suspend and delete members,
 * plus the overview counters.
 */
@Service
@RequiredArgsConstructor
public class AdminUserService {

	private static final Logger log = LoggerFactory.getLogger(AdminUserService.class);

	private static final int MAX_WINDOW_DAYS = 90;

	private final UserRepository userRepository;
	private final UserService userService;
	private final CurrentUser currentUser;
	private final SessionRevoker sessionRevoker;
	private final AvatarService avatarService;
	private final ApplicationEventPublisher events;

	@Transactional(readOnly = true)
	public Page<AdminUserRow> list(String query, Role role, AdminUserRow.AccountStatus status,
			Pageable pageable) {
		String pattern = (query == null || query.isBlank())
				? null
				: "%" + escapeLike(query.trim().toLowerCase(Locale.ROOT)) + "%";
		Boolean suspended = status == null
				? null
				: status == AdminUserRow.AccountStatus.SUSPENDED;
		return userRepository.search(pattern, role, suspended, pageable)
				.map(AdminUserRow::from);
	}

	/** % and _ typed by the admin are plain characters, not LIKE wildcards ('!' escapes them). */
	private static String escapeLike(String text) {
		return text.replace("!", "!!").replace("%", "!%").replace("_", "!_");
	}

	@Transactional(readOnly = true)
	public AdminUserDetail get(UUID id) {
		return AdminUserDetail.from(require(id));
	}

	/** The "edit" of the CRUD. Reuses the same validation and normalisation as /me. */
	@Transactional
	public AdminUserDetail updateProfile(UUID id, UpdateProfileRequest request) {
		AuthenticatedUser actor = currentUser.currentUser();
		refuseWhenModeratorTargetsStaff(actor, require(id));
		return AdminUserDetail.from(userService.updateProfile(id, request));
	}

	@Transactional
	public AdminUserDetail changeRole(UUID id, ChangeRoleRequest request) {
		AuthenticatedUser actor = currentUser.currentUser();
		refuseSelf(actor, id, "own role");

		// The administrator is a single root account. Granting the role would create a
		// second one, which could then demote, suspend or delete the first.
		if (request.role() == Role.ADMIN) {
			throw new ForbiddenException("ADMIN_ROLE_RESERVED",
					"There is only one administrator; that role cannot be granted.");
		}

		User target = require(id);
		refuseWhenModeratorTargetsStaff(actor, target);
		refuseWhenTargetIsAdmin(target);

		if (target.getRole() == request.role()) {
			return AdminUserDetail.from(target);
		}
		target.changeRole(request.role());
		log.info("{} changed the role of {} to {}", actor.id(), id, request.role());
		return AdminUserDetail.from(target);
	}

	@Transactional
	public AdminUserDetail suspend(UUID id) {
		AuthenticatedUser actor = currentUser.currentUser();
		refuseSelf(actor, id, "own account");

		User target = require(id);
		refuseWhenModeratorTargetsStaff(actor, target);
		refuseWhenTargetIsAdmin(target);

		if (!target.isSuspended()) {
			target.suspend(Instant.now());
			// The flag cuts off access tokens on their next use (TokenService reads it).
			// Revoking the refresh tokens removes the stored sessions as well, so
			// nothing is left to resume if the account is reactivated later.
			int revoked = sessionRevoker.revokeAllForUser(id);
			// Inside the transaction on purpose: a listener in another feature (session/
			// cancels the member's bookings) saves with the suspension or not at all.
			events.publishEvent(new UserSuspended(id));
			log.info("{} suspended {}; revoked {} live token(s)", actor.id(), id, revoked);
		}
		return AdminUserDetail.from(target);
	}

	@Transactional
	public AdminUserDetail reactivate(UUID id) {
		AuthenticatedUser actor = currentUser.currentUser();
		User target = require(id);
		refuseWhenModeratorTargetsStaff(actor, target);

		target.reactivate();
		log.info("{} reactivated {}", actor.id(), id);
		return AdminUserDetail.from(target);
	}

	/** Hard delete. */
	@Transactional
	public void delete(UUID id) {
		AuthenticatedUser actor = currentUser.currentUser();
		refuseSelf(actor, id, "own account");

		User target = require(id);
		refuseWhenModeratorTargetsStaff(actor, target);
		refuseWhenTargetIsAdmin(target);

		sessionRevoker.revokeAllForUser(id);
		avatarService.forgetPicture(target);
		userRepository.delete(target);
		log.warn("{} deleted account {} ({})", actor.id(), id, target.getUsername());
	}

	@Transactional(readOnly = true)
	public UserStatsResponse stats(int days) {
		int window = Math.max(1, Math.min(days, MAX_WINDOW_DAYS));
		Instant since = LocalDate.now(ZoneOffset.UTC)
				.minusDays(window - 1L)
				.atStartOfDay(ZoneOffset.UTC)
				.toInstant();

		long total = userRepository.count();
		long suspended = userRepository.countBySuspendedAtIsNotNull();

		Map<LocalDate, Long> counted = new HashMap<>();
		for (UserRepository.DailyCount row : userRepository.countRegistrationsPerDay(since)) {
			counted.put(row.getDay(), row.getTotal());
		}

		// The query returns only the days that have rows. Left as-is, the chart would
		// skip quiet days and overstate the trend, so the gaps are filled with zeros.
		List<UserStatsResponse.DailyRegistrations> perDay = new ArrayList<>(window);
		LocalDate firstDay = since.atZone(ZoneOffset.UTC).toLocalDate();
		for (int offset = 0; offset < window; offset++) {
			LocalDate day = firstDay.plusDays(offset);
			perDay.add(new UserStatsResponse.DailyRegistrations(
					day, counted.getOrDefault(day, 0L)));
		}

		return new UserStatsResponse(total, total - suspended, suspended,
				userRepository.countByCreatedAtAfter(since), window, perDay, Instant.now());
	}

	// --- rules a path cannot express ------------------------------------------------

	private User require(UUID id) {
		return userRepository.findById(id).orElseThrow(
				() -> new NotFoundException("USER_NOT_FOUND", "No user with that id."));
	}

	private void refuseSelf(AuthenticatedUser actor, UUID targetId, String what) {
		if (actor.id().equals(targetId)) {
			throw new ConflictException("CANNOT_TARGET_SELF",
					"You cannot change your " + what + " from here.");
		}
	}

	/** A moderator handles regular users. */
	private void refuseWhenModeratorTargetsStaff(AuthenticatedUser actor, User target) {
		if (actor.role() == Role.MODERATOR && target.getRole() != Role.USER) {
			throw new ForbiddenException("MODERATOR_CANNOT_TARGET_STAFF",
					"A moderator can only act on regular users.");
		}
	}

	/** The root account is out of reach of the API. */
	private void refuseWhenTargetIsAdmin(User target) {
		if (target.getRole() == Role.ADMIN) {
			throw new ForbiddenException("ADMIN_IS_PROTECTED",
					"The administrator account cannot be changed from here.");
		}
	}
}
