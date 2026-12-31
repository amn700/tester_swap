package com.trendenden.backend.friend.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

// One row per pair of users (V31). The requester sent the request, the addressee received it.
@Entity
@Table(name = "friendships")
public class Friendship {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "requester_id", nullable = false)
    private UUID requesterId;

    @Column(name = "addressee_id", nullable = false)
    private UUID addresseeId;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private FriendshipStatus status = FriendshipStatus.PENDING;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "accepted_at")
    private Instant acceptedAt;

    protected Friendship() {}

    public Friendship(UUID requesterId, UUID addresseeId) {
        this.requesterId = requesterId;
        this.addresseeId = addresseeId;
    }

    public void accept() {
        status = FriendshipStatus.ACCEPTED;
        acceptedAt = Instant.now();
    }

    // The user on the other side of the pair, seen from "me".
    public UUID otherUser(UUID me) {
        return requesterId.equals(me) ? addresseeId : requesterId;
    }

    public boolean isPending() {
        return status == FriendshipStatus.PENDING;
    }

    public UUID getId() {
        return id;
    }
    public UUID getRequesterId() {
        return requesterId;
    }
    public UUID getAddresseeId() {
        return addresseeId;
    }
    public FriendshipStatus getStatus() {
        return status;
    }
    public Instant getCreatedAt() {
        return createdAt;
    }
    public Instant getAcceptedAt() {
        return acceptedAt;
    }
}