package com.trendenden.backend.friend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record SendDirectMessageRequest(
        @NotNull UUID recipientId,
        @NotBlank @Size(max = 2000) String content
) {}