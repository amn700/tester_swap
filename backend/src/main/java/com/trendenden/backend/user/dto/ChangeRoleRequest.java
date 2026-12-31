package com.trendenden.backend.user.dto;

import com.trendenden.backend.common.security.Role;
import jakarta.validation.constraints.NotNull;

/** {@code PATCH /api/admin/users/{id}/role}. */
public record ChangeRoleRequest(@NotNull Role role) {
}
