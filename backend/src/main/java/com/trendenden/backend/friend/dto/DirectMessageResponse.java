package com.trendenden.backend.friend.dto;

import com.trendenden.backend.friend.entity.DirectMessage;
import java.time.Instant;
import java.util.UUID;

public record DirectMessageResponse(UUID id, UUID senderId, UUID recipientId, String content, Instant createdAt) {

    public static DirectMessageResponse from(DirectMessage m) {
        return new DirectMessageResponse(m.getId(), m.getSenderId(), m.getRecipientId(), m.getContent(), m.getCreatedAt());
    }
}