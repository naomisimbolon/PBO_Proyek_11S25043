package org.delcom.naomispringboothabittracker.adapter.persistence.inmemory;

import org.delcom.naomispringboothabittracker.domain.model.HabitLog;
import org.delcom.naomispringboothabittracker.domain.port.HabitLogRepository;

import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

public class InMemoryHabitLogRepository implements HabitLogRepository {

    private final Map<UUID, HabitLog> store = new ConcurrentHashMap<>();

    @Override
    public HabitLog save(HabitLog log) {
        store.put(log.id(), log);
        return log;
    }

    @Override
    public Optional<HabitLog> findByHabitIdAndDate(UUID habitId, LocalDate date) {
        return store.values().stream()
                .filter(l -> l.habitId().equals(habitId) && l.logDate().equals(date))
                .findFirst();
    }

    @Override
    public List<HabitLog> findByHabitIdOrderByLogDateDesc(UUID habitId) {
        return store.values().stream()
                .filter(l -> l.habitId().equals(habitId))
                .sorted(Comparator.comparing(HabitLog::logDate).reversed())
                .toList();
    }

    @Override
    public List<HabitLog> findByUserIdOrderByLogDateDesc(UUID userId) {
        return store.values().stream()
                .filter(l -> l.userId().equals(userId))
                .sorted(Comparator.comparing(HabitLog::logDate).reversed())
                .toList();
    }

    @Override
    public void deleteById(UUID id) {
        store.remove(id);
    }
}
