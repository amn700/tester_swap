package com.trendenden.backend.user.repository;

import com.trendenden.backend.common.security.Role;
import com.trendenden.backend.user.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** All lookups take already-lowercased values. */
public interface UserRepository extends JpaRepository<User, UUID> {

	Optional<User> findByEmail(String email);

	boolean existsByEmail(String email);

	boolean existsByUsername(String username);

	boolean existsByRole(Role role);

	long countBySuspendedAtIsNotNull();

	long countByCreatedAtAfter(Instant since);

	/** The admin member list. */
	@Query("""
			select u from User u
			where (:query is null
			       or lower(u.username) like :query escape '!'
			       or lower(u.displayName) like :query escape '!'
			       or lower(u.email) like :query escape '!')
			  and (:role is null or u.role = :role)
			  and (:suspended is null
			       or (:suspended = true and u.suspendedAt is not null)
			       or (:suspended = false and u.suspendedAt is null))
			""")
	Page<User> search(@Param("query") String query,
			@Param("role") Role role,
			@Param("suspended") Boolean suspended,
			Pageable pageable);

	/** Registrations per day for the overview chart, oldest first. */
	@Query(value = """
			select cast(date_trunc('day', created_at) as date) as day, count(*) as total
			from users
			where created_at >= :since
			group by 1
			order by 1
			""", nativeQuery = true)
	List<DailyCount> countRegistrationsPerDay(@Param("since") Instant since);

	/** Projection for {@link #countRegistrationsPerDay(Instant)}. */
	interface DailyCount {

		LocalDate getDay();

		long getTotal();
	}
}
