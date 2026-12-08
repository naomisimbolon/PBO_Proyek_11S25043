package org.delcom.naomispringboothabittracker.domain.model;

import java.io.Serializable;
import java.util.UUID;

public record AuthSession(
        UUID userId,
        String name,
        String username,
        UserRole role,
        String avatarUrl
) implements Serializable {
    public boolean isAdmin() {
        return role == UserRole.ADMIN;
    }
}
