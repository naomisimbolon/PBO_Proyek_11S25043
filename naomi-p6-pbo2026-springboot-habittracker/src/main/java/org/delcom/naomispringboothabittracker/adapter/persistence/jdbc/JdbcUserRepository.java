package org.delcom.naomispringboothabittracker.adapter.persistence.jdbc;

import org.delcom.naomispringboothabittracker.domain.model.User;
import org.delcom.naomispringboothabittracker.domain.model.UserRole;
import org.delcom.naomispringboothabittracker.domain.port.UserRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public class JdbcUserRepository implements UserRepository {

    private final JdbcTemplate jdbcTemplate;

    private final RowMapper<User> rowMapper = (rs, rowNum) -> new User(
            UUID.fromString(rs.getString("id")),
            rs.getString("name"),
            rs.getString("username"),
            rs.getString("password_hash"),
            UserRole.valueOf(rs.getString("role")),
            rs.getString("bio"),
            rs.getString("avatar_url"),
            rs.getTimestamp("created_at").toInstant()
    );

    public JdbcUserRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public User save(User user) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users WHERE id = ?",
                Integer.class,
                user.id().toString()
        );
        if (count != null && count > 0) {
            jdbcTemplate.update(
                    "UPDATE users SET name = ?, username = ?, password_hash = ?, role = ?, bio = ?, avatar_url = ? WHERE id = ?",
                    user.name(),
                    user.username(),
                    user.passwordHash(),
                    user.role().name(),
                    user.bio(),
                    user.avatarUrl(),
                    user.id().toString()
            );
        } else {
            jdbcTemplate.update(
                    "INSERT INTO users (id, name, username, password_hash, role, bio, avatar_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    user.id().toString(),
                    user.name(),
                    user.username(),
                    user.passwordHash(),
                    user.role().name(),
                    user.bio(),
                    user.avatarUrl(),
                    Timestamp.from(user.createdAt())
            );
        }
        return user;
    }

    @Override
    public Optional<User> findById(UUID id) {
        List<User> list = jdbcTemplate.query(
                "SELECT id, name, username, password_hash, role, bio, avatar_url, created_at FROM users WHERE id = ?",
                rowMapper,
                id.toString()
        );
        return list.stream().findFirst();
    }

    @Override
    public Optional<User> findByUsername(String username) {
        List<User> list = jdbcTemplate.query(
                "SELECT id, name, username, password_hash, role, bio, avatar_url, created_at FROM users WHERE LOWER(username) = LOWER(?)",
                rowMapper,
                username
        );
        return list.stream().findFirst();
    }

    @Override
    public List<User> findAllOrderByCreatedAtDesc() {
        return jdbcTemplate.query(
                "SELECT id, name, username, password_hash, role, bio, avatar_url, created_at FROM users ORDER BY created_at DESC",
                rowMapper
        );
    }

    @Override
    public boolean existsByUsername(String username) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users WHERE LOWER(username) = LOWER(?)",
                Integer.class,
                username
        );
        return count != null && count > 0;
    }
}
