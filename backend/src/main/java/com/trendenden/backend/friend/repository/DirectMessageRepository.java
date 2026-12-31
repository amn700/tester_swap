package com.trendenden.backend.friend.repository;

import com.trendenden.backend.friend.dto.UnreadCountResponse;
import com.trendenden.backend.friend.entity.DirectMessage;
import java.util.UUID;
import java.util.List;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DirectMessageRepository extends JpaRepository<DirectMessage, UUID> {

    // The conversation between a and b, both directions, newest first.
    @Query("SELECT m FROM DirectMessage m WHERE (m.senderId = :a AND m.recipientId = :b)"
            + " OR (m.senderId = :b AND m.recipientId = :a) ORDER BY m.createdAt DESC")
    Page<DirectMessage> findConversation(@Param("a") UUID a, @Param("b") UUID b, Pageable pageable);

    // Unread messages I received, counted by sender, from friends only: a removed friend's
    // messages stay unread and come back if you become friends again.
    @Query("SELECT new com.trendenden.backend.friend.dto.UnreadCountResponse(m.senderId, COUNT(m))"
            + " FROM DirectMessage m WHERE m.recipientId = :me AND m.readAt IS NULL"
            + " AND EXISTS (SELECT f FROM Friendship f"
            + " WHERE f.status = com.trendenden.backend.friend.entity.FriendshipStatus.ACCEPTED"
            + " AND ((f.requesterId = m.senderId AND f.addresseeId = :me)"
            + " OR (f.requesterId = :me AND f.addresseeId = m.senderId)))"
            + " GROUP BY m.senderId")
    List<UnreadCountResponse> countUnreadBySender(@Param("me") UUID me);

    // Everything `from` sent me and I haven't read: read now. Returns how many changed.
    @Modifying
    @Query("UPDATE DirectMessage m SET m.readAt = :now"
            + " WHERE m.senderId = :from AND m.recipientId = :me AND m.readAt IS NULL")
      int markRead(@Param("me") UUID me, @Param("from") UUID from, @Param("now") Instant now);

}