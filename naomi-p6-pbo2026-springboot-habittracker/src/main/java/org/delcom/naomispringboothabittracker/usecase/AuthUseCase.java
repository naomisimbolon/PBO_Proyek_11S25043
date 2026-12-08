package org.delcom.naomispringboothabittracker.usecase;

import org.delcom.naomispringboothabittracker.domain.model.AuthSession;
import org.delcom.naomispringboothabittracker.domain.model.User;
import org.delcom.naomispringboothabittracker.domain.model.UserRole;
import org.delcom.naomispringboothabittracker.domain.port.UserRepository;
import org.delcom.naomispringboothabittracker.domain.util.PasswordHasher;

import java.time.Instant;
import java.util.UUID;

public class AuthUseCase {

    private final UserRepository userRepository;

    public AuthUseCase(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public AuthSession register(String name, String username, String rawPassword) {
        String cleanName = requireNonBlank(name, "Nama wajib diisi");
        String cleanUsername = requireNonBlank(username, "Username wajib diisi").toLowerCase();
        String cleanPass = requireNonBlank(rawPassword, "Password wajib diisi");
        if (cleanUsername.length() < 3) {
            throw new IllegalArgumentException("Username minimal 3 karakter");
        }
        if (cleanPass.length() < 6) {
            throw new IllegalArgumentException("Password minimal 6 karakter");
        }
        if (userRepository.existsByUsername(cleanUsername)) {
            throw new IllegalArgumentException("Username sudah digunakan");
        }

        User user = new User(
                UUID.randomUUID(),
                cleanName,
                cleanUsername,
                PasswordHasher.sha256(cleanPass),
                UserRole.USER,
                "",
                null,
                Instant.now()
        );
        User saved = userRepository.save(user);
        return toSession(saved);
    }

    public AuthSession login(String username, String rawPassword) {
        String cleanUsername = requireNonBlank(username, "Username wajib diisi").toLowerCase();
        String cleanPass = requireNonBlank(rawPassword, "Password wajib diisi");

        User user = userRepository.findByUsername(cleanUsername)
                .orElseThrow(() -> new IllegalArgumentException("Username atau password salah"));

        if (!PasswordHasher.matches(cleanPass, user.passwordHash())) {
            throw new IllegalArgumentException("Username atau password salah");
        }
        return toSession(user);
    }

    public void seedRootAdmin(String name, String username, String rawPassword) {
        if (username == null || username.isBlank() || rawPassword == null || rawPassword.isBlank()) {
            return;
        }
        String cleanUsername = username.trim().toLowerCase();
        String cleanName = (name == null || name.isBlank()) ? "Administrator" : name.trim();
        if (userRepository.existsByUsername(cleanUsername)) {
            return;
        }
        User admin = new User(
                UUID.randomUUID(),
                cleanName,
                cleanUsername,
                PasswordHasher.sha256(rawPassword),
                UserRole.ADMIN,
                "Administrator sistem Habit Tracker",
                null,
                Instant.now()
        );
        userRepository.save(admin);
    }

    private AuthSession toSession(User user) {
        return new AuthSession(user.id(), user.name(), user.username(), user.role(), user.avatarUrl());
    }

    private String requireNonBlank(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        return value.trim();
    }
}
