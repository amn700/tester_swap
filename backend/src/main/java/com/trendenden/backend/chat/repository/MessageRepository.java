package com.trendenden.backend.chat.repository;

import com.trendenden.backend.chat.entity.Message;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MessageRepository extends JpaRepository<Message, UUID> {
        Page<Message> findByBookingIdOrderByCreatedAtDesc(UUID bookingId, Pageable pageable);
        
        @Modifying
        @Query("DELETE FROM Message m WHERE m.bookingId = :bookingId")
        int deleteByBookingId(@Param("bookingId") UUID bookingId);
}