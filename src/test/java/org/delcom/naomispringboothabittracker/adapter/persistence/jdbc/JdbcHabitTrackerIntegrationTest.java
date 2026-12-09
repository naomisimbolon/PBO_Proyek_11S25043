package org.delcom.naomispringboothabittracker.adapter.persistence.jdbc;

import org.delcom.naomispringboothabittracker.domain.model.*;
import org.delcom.naomispringboothabittracker.domain.util.PasswordHasher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class JdbcHabitTrackerIntegrationTest {

    private JdbcUserRepository userRepository;
    private JdbcHabitRepository habitRepository;
    private JdbcHabitLogRepository logRepository;

    @BeforeEach
    void setUp() {
        DriverManagerDataSource ds = new DriverManagerDataSource();
        ds.setDriverClassName("org.h2.Driver");
        ds.setUrl("jdbc:h2:mem:habittracker_test_" + UUID.randomUUID() + ";MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1");
        ds.setUsername("sa");
        ds.setPassword("");

        new ResourceDatabasePopulator(new ClassPathResource("schema.sql")).execute(ds);

        JdbcTemplate jdbcTemplate = new JdbcTemplate(ds);
        userRepository = new JdbcUserRepository(jdbcTemplate);
        habitRepository = new JdbcHabitRepository(jdbcTemplate);
        logRepository = new JdbcHabitLogRepository(jdbcTemplate);
    }

    @Test
    void shouldPersistUsersHabitsAndLogsInH2PostgresMode() {
        UUID userId = UUID.randomUUID();
        User user = new User(
                userId,
                "Naomi Simbolon",
                "naomi",
                PasswordHasher.sha256("password123"),
                UserRole.USER,
                "Mahasiswa Delcom",
                null,
                Instant.now()
        );
        userRepository.save(user);
        assertTrue(userRepository.existsByUsername("naomi"));

        Instant t1 = Instant.now();
        Habit h1 = new Habit(UUID.randomUUID(), userId, "Olahraga Pagi", "20 menit", "Kesehatan", HabitFrequency.DAILY, 1, null, t1, t1);
        Habit h2 = new Habit(UUID.randomUUID(), userId, "Coding Clean Arch", "1 modul", "Belajar", HabitFrequency.WEEKLY, 3, "/uploads/covers/sample.png", t1.plusSeconds(2), t1.plusSeconds(2));
        habitRepository.save(h1);
        habitRepository.save(h2);

        List<Habit> habits = habitRepository.findByUserIdOrderByCreatedAtDesc(userId);
        assertEquals(2, habits.size());
        assertEquals("Coding Clean Arch", habits.getFirst().title());

        HabitLog log = new HabitLog(UUID.randomUUID(), h1.id(), userId, LocalDate.now(), 1, "Selesai", Instant.now());
        logRepository.save(log);

        assertEquals(1, logRepository.findByHabitIdOrderByLogDateDesc(h1.id()).size());
    }
}
