package com.trendenden.backend.friend.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record SendFriendRequest(@NotNull UUID userId) {}