package org.delcom.naomispringboothabittracker.domain.model;

import java.time.Instant;
import java.util.UUID;

public record User(
        UUID id,
        String name,
        String username,
        String passwordHash,
        UserRole role,
        String bio,
        String avatarUrl,
        Instant createdAt
) {
    public User withProfile(String newName, String newBio) {
        return new User(id, newName, username, passwordHash, role, newBio, avatarUrl, createdAt);
    }

    public User withAvatar(String newAvatarUrl) {
        return new User(id, name, username, passwordHash, role, bio, newAvatarUrl, createdAt);
    }
}
