package org.delcom.naomispringboothabittracker.domain.port;

import org.delcom.naomispringboothabittracker.domain.model.HabitLog;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface HabitLogRepository {
    HabitLog save(HabitLog log);

    Optional<HabitLog> findByHabitIdAndDate(UUID habitId, LocalDate date);

    List<HabitLog> findByHabitIdOrderByLogDateDesc(UUID habitId);

    List<HabitLog> findByUserIdOrderByLogDateDesc(UUID userId);

    void deleteById(UUID id);
}
