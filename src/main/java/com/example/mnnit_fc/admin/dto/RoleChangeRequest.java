package com.example.mnnit_fc.admin.dto;

import com.example.mnnit_fc.core.enums.Role;
import jakarta.validation.constraints.NotNull;

// Body of PUT /api/super-admin/members/{regNo}/role, e.g. { "role": "ROLE_ADMIN" }
public record RoleChangeRequest(
        @NotNull(message = "Role is required") Role role
) {
}
