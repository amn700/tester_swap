package com.trendenden.backend.friend.repository;

import com.trendenden.backend.friend.entity.Friendship;
import com.trendenden.backend.friend.entity.FriendshipStatus;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FriendshipRepository extends JpaRepository<Friendship, UUID> {

    // The row between a and b, whatever the direction.
    @Query("SELECT f FROM Friendship f WHERE (f.requesterId = :a AND f.addresseeId = :b)"
            + " OR (f.requesterId = :b AND f.addresseeId = :a)")
    Optional<Friendship> findPair(@Param("a") UUID a, @Param("b") UUID b);

    // My friends: accepted rows where I am on either side.
    @Query("SELECT f FROM Friendship f WHERE f.status = :status"
            + " AND (f.requesterId = :userId OR f.addresseeId = :userId) ORDER BY f.acceptedAt DESC")
    List<Friendship> findByUserAndStatus(@Param("userId") UUID userId, @Param("status") FriendshipStatus status);
   
    // Locks the row until commit: two answers to the same request can't both go through.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT f FROM Friendship f WHERE f.id = :id")
    Optional<Friendship> findByIdForUpdate(@Param("id") UUID id);
    
    // Requests I received / I sent, newest first.
    List<Friendship> findByAddresseeIdAndStatusOrderByCreatedAtDesc(UUID addresseeId, FriendshipStatus status);
    List<Friendship> findByRequesterIdAndStatusOrderByCreatedAtDesc(UUID requesterId, FriendshipStatus status);
}