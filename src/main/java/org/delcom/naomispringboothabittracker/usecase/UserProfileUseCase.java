package org.delcom.naomispringboothabittracker.usecase;

import org.delcom.naomispringboothabittracker.domain.model.AuthSession;
import org.delcom.naomispringboothabittracker.domain.model.User;
import org.delcom.naomispringboothabittracker.domain.model.UserRole;
import org.delcom.naomispringboothabittracker.domain.port.FileStoragePort;
import org.delcom.naomispringboothabittracker.domain.port.UserRepository;

import java.util.List;
import java.util.UUID;

public class UserProfileUseCase {

    private final UserRepository userRepository;
    private final FileStoragePort fileStoragePort;

    public UserProfileUseCase(UserRepository userRepository, FileStoragePort fileStoragePort) {
        this.userRepository = userRepository;
        this.fileStoragePort = fileStoragePort;
    }

    public User getProfile(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("Pengguna tidak ditemukan"));
    }

    public AuthSession updateProfile(UUID userId, String name, String bio) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Nama tidak boleh kosong");
        }
        User existing = getProfile(userId);
        User updated = existing.withProfile(name.trim(), bio == null ? "" : bio.trim());
        User saved = userRepository.save(updated);
        return new AuthSession(saved.id(), saved.name(), saved.username(), saved.role(), saved.avatarUrl());
    }

    public AuthSession uploadAvatar(UUID userId, String filename, byte[] bytes) {
        User existing = getProfile(userId);
        String url = fileStoragePort.storeImage("avatars", filename, bytes);
        User saved = userRepository.save(existing.withAvatar(url));
        return new AuthSession(saved.id(), saved.name(), saved.username(), saved.role(), saved.avatarUrl());
    }

    public List<User> listAllUsers(AuthSession actor) {
        if (actor == null || actor.role() != UserRole.ADMIN) {
            throw new SecurityException("Akses ditolak: hanya Admin yang dapat melihat daftar pengguna");
        }
        return userRepository.findAllOrderByCreatedAtDesc();
    }
}
