package org.delcom.naomispringboothabittracker.domain.port;

import org.delcom.naomispringboothabittracker.domain.model.Habit;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface HabitRepository {
    Habit save(Habit habit);

    Optional<Habit> findById(UUID id);

    List<Habit> findByUserIdOrderByCreatedAtDesc(UUID userId);

    void deleteById(UUID id);
}
