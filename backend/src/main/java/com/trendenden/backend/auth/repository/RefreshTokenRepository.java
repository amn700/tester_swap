package com.trendenden.backend.auth.repository;

import com.trendenden.backend.auth.entity.RefreshToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, UUID> {

	/** Looks up by hash alone, including revoked and expired rows. */
	Optional<RefreshToken> findByTokenHash(String tokenHash);

	/** The same lookup, holding the row until the transaction ends ({@code SELECT ... FOR UPDATE}). */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select t from RefreshToken t where t.tokenHash = :tokenHash")
	Optional<RefreshToken> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

	List<RefreshToken> findByUserIdAndRevokedAtIsNull(UUID userId);

	/**
	 * Revokes every live token of one user: used on logout-everywhere, on password change, and when
	 * a reused token shows the family is compromised.
	 */
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("update RefreshToken t set t.revokedAt = :at "
			+ "where t.user.id = :userId and t.revokedAt is null")
	int revokeAllForUser(@Param("userId") UUID userId, @Param("at") Instant at);
}
