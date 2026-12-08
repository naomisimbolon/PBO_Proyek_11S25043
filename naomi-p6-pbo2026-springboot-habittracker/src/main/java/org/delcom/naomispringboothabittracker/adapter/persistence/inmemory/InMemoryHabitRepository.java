package org.delcom.naomispringboothabittracker.adapter.persistence.inmemory;

import org.delcom.naomispringboothabittracker.domain.model.Habit;
import org.delcom.naomispringboothabittracker.domain.port.HabitRepository;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

public class InMemoryHabitRepository implements HabitRepository {

    private final Map<UUID, Habit> store = new ConcurrentHashMap<>();

    @Override
    public Habit save(Habit habit) {
        store.put(habit.id(), habit);
        return habit;
    }

    @Override
    public Optional<Habit> findById(UUID id) {
        return Optional.ofNullable(store.get(id));
    }

    @Override
    public List<Habit> findByUserIdOrderByCreatedAtDesc(UUID userId) {
        return store.values().stream()
                .filter(h -> h.userId().equals(userId))
                .sorted(Comparator.comparing(Habit::createdAt).reversed())
                .toList();
    }

    @Override
    public void deleteById(UUID id) {
        store.remove(id);
    }
}
