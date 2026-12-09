package org.delcom.naomispringboothabittracker.adapter.persistence.jdbc;

import org.delcom.naomispringboothabittracker.domain.model.Habit;
import org.delcom.naomispringboothabittracker.domain.model.HabitFrequency;
import org.delcom.naomispringboothabittracker.domain.port.HabitRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Timestamp;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public class JdbcHabitRepository implements HabitRepository {

    private final JdbcTemplate jdbcTemplate;

    private final RowMapper<Habit> rowMapper = (rs, rowNum) -> new Habit(
            UUID.fromString(rs.getString("id")),
            UUID.fromString(rs.getString("user_id")),
            rs.getString("title"),
            rs.getString("description"),
            rs.getString("category"),
            HabitFrequency.valueOf(rs.getString("frequency")),
            rs.getInt("target_count"),
            rs.getString("cover_image_url"),
            rs.getTimestamp("created_at").toInstant(),
            rs.getTimestamp("updated_at").toInstant()
    );

    public JdbcHabitRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public Habit save(Habit habit) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM habits WHERE id = ?",
                Integer.class,
                habit.id().toString()
        );
        if (count != null && count > 0) {
            jdbcTemplate.update(
                    "UPDATE habits SET title = ?, description = ?, category = ?, frequency = ?, target_count = ?, cover_image_url = ?, updated_at = ? WHERE id = ?",
                    habit.title(),
                    habit.description(),
                    habit.category(),
                    habit.frequency().name(),
                    habit.targetCount(),
                    habit.coverImageUrl(),
                    Timestamp.from(habit.updatedAt()),
                    habit.id().toString()
            );
        } else {
            jdbcTemplate.update(
                    "INSERT INTO habits (id, user_id, title, description, category, frequency, target_count, cover_image_url, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    habit.id().toString(),
                    habit.userId().toString(),
                    habit.title(),
                    habit.description(),
                    habit.category(),
                    habit.frequency().name(),
                    habit.targetCount(),
                    habit.coverImageUrl(),
                    Timestamp.from(habit.createdAt()),
                    Timestamp.from(habit.updatedAt())
            );
        }
        return habit;
    }

    @Override
    public Optional<Habit> findById(UUID id) {
        List<Habit> list = jdbcTemplate.query(
                "SELECT id, user_id, title, description, category, frequency, target_count, cover_image_url, created_at, updated_at FROM habits WHERE id = ?",
                rowMapper,
                id.toString()
        );
        return list.stream().findFirst();
    }

    @Override
    public List<Habit> findByUserIdOrderByCreatedAtDesc(UUID userId) {
        return jdbcTemplate.query(
                "SELECT id, user_id, title, description, category, frequency, target_count, cover_image_url, created_at, updated_at FROM habits WHERE user_id = ? ORDER BY created_at DESC",
                rowMapper,
                userId.toString()
        );
    }

    @Override
    public void deleteById(UUID id) {
        jdbcTemplate.update("DELETE FROM habits WHERE id = ?", id.toString());
    }
}
