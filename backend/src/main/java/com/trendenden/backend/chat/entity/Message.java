package com.trendenden.backend.chat.entity;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "messages")
public class Message{

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "booking_id", nullable = false)
    private UUID bookingId;

    @Column(name = "sender_id", nullable = false)
    private UUID senderId;

    @Column(name = "content", nullable = false)
    private String content;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "read_at")
    private Instant readAt;

    protected Message(){}

    public Message(UUID bookingId, UUID senderId, String content){
        this.bookingId = bookingId;
        this.senderId = senderId;
        this.content = content;
    }

    public UUID getId(){ 
        return id;
    }
    public UUID getBookingId(){ 
        return bookingId;
    }
    public UUID getSenderId(){ 
        return senderId;
}
    public String getContent(){ 
        return content;
    }
    public Instant getCreatedAt(){ 
        return createdAt;
    }
    public Instant getReadAt(){ 
        return readAt;
    }

    public void markRead(){
        if (readAt == null){
            readAt = Instant.now();
        }
    }
    
}