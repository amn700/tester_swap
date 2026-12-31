package com.trendenden.backend.realtime.canvas;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

// data = whatever the frontend draws (a stroke, a text, "clear"...), as a JSON string.
// The backend never reads it, it only passes it to the other person.
public record CanvasStroke(
        @NotNull UUID bookingId,
        @NotBlank @Size(max = 20000) String data
) {}