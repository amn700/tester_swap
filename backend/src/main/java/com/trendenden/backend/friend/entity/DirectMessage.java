package com.trendenden.backend.friend.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "direct_messages")
public class DirectMessage {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "sender_id", nullable = false)
    private UUID senderId;

    @Column(name = "recipient_id", nullable = false)
    private UUID recipientId;

    @Column(name = "content", nullable = false)
    private String content;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    // null until the recipient opens the conversation (set in bulk by DirectMessageRepository.markRead)
    @Column(name = "read_at")
    private Instant readAt;

    protected DirectMessage() {}

    public DirectMessage(UUID senderId, UUID recipientId, String content) {
        this.senderId = senderId;
        this.recipientId = recipientId;
        this.content = content;
    }

    public UUID getId() {
        return id;
    }
    public UUID getSenderId() {
        return senderId;
    }
    public UUID getRecipientId() {
        return recipientId;
    }
    public String getContent() {
        return content;
    }
    public Instant getCreatedAt() {
        return createdAt;
    }
    public Instant getReadAt() {
        return readAt;
    }
}