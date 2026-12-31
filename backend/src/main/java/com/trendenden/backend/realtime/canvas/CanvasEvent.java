package com.trendenden.backend.realtime.canvas;

import java.util.UUID;

public record CanvasEvent(UUID bookingId, UUID from, String data) {}