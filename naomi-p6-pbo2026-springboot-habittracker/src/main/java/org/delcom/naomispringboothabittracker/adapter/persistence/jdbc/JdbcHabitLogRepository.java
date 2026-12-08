package org.delcom.naomispringboothabittracker.adapter.persistence.jdbc;

import org.delcom.naomispringboothabittracker.domain.model.HabitLog;
import org.delcom.naomispringboothabittracker.domain.port.HabitLogRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public class JdbcHabitLogRepository implements HabitLogRepository {

    private final JdbcTemplate jdbcTemplate;

    private final RowMapper<HabitLog> rowMapper = (rs, rowNum) -> new HabitLog(
            UUID.fromString(rs.getString("id")),
            UUID.fromString(rs.getString("habit_id")),
            UUID.fromString(rs.getString("user_id")),
            rs.getDate("log_date").toLocalDate(),
            rs.getInt("completed_count"),
            rs.getString("note"),
            rs.getTimestamp("created_at").toInstant()
    );

    public JdbcHabitLogRepository(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public HabitLog save(HabitLog log) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM habit_logs WHERE id = ?",
                Integer.class,
                log.id().toString()
        );
        if (count != null && count > 0) {
            jdbcTemplate.update(
                    "UPDATE habit_logs SET completed_count = ?, note = ? WHERE id = ?",
                    log.completedCount(),
                    log.note(),
                    log.id().toString()
            );
        } else {
            jdbcTemplate.update(
                    "INSERT INTO habit_logs (id, habit_id, user_id, log_date, completed_count, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    log.id().toString(),
                    log.habitId().toString(),
                    log.userId().toString(),
                    Date.valueOf(log.logDate()),
                    log.completedCount(),
                    log.note(),
                    Timestamp.from(log.createdAt())
            );
        }
        return log;
    }

    @Override
    public Optional<HabitLog> findByHabitIdAndDate(UUID habitId, LocalDate date) {
        List<HabitLog> list = jdbcTemplate.query(
                "SELECT id, habit_id, user_id, log_date, completed_count, note, created_at FROM habit_logs WHERE habit_id = ? AND log_date = ?",
                rowMapper,
                habitId.toString(),
                Date.valueOf(date)
        );
        return list.stream().findFirst();
    }

    @Override
    public List<HabitLog> findByHabitIdOrderByLogDateDesc(UUID habitId) {
        return jdbcTemplate.query(
                "SELECT id, habit_id, user_id, log_date, completed_count, note, created_at FROM habit_logs WHERE habit_id = ? ORDER BY log_date DESC",
                rowMapper,
                habitId.toString()
        );
    }

    @Override
    public List<HabitLog> findByUserIdOrderByLogDateDesc(UUID userId) {
        return jdbcTemplate.query(
                "SELECT id, habit_id, user_id, log_date, completed_count, note, created_at FROM habit_logs WHERE user_id = ? ORDER BY log_date DESC",
                rowMapper,
                userId.toString()
        );
    }

    @Override
    public void deleteById(UUID id) {
        jdbcTemplate.update("DELETE FROM habit_logs WHERE id = ?", id.toString());
    }
}
