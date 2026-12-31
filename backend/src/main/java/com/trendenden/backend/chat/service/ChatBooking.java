package com.trendenden.backend.chat.service;

import java.util.UUID;
import java.time.Instant;

// Only what chat needs from a booking: who is in it and its status.
public record ChatBooking(UUID id, UUID teacherId, UUID learnerId, String status, Instant startsAt,
                          boolean videoCall) {}