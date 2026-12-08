package org.delcom.naomispringboothabittracker.usecase;

import org.delcom.naomispringboothabittracker.domain.model.Habit;
import org.delcom.naomispringboothabittracker.domain.model.HabitLog;
import org.delcom.naomispringboothabittracker.domain.port.HabitLogRepository;
import org.delcom.naomispringboothabittracker.domain.port.HabitRepository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public class HabitLogUseCase {

    private final HabitRepository habitRepository;
    private final HabitLogRepository habitLogRepository;

    public HabitLogUseCase(HabitRepository habitRepository, HabitLogRepository habitLogRepository) {
        this.habitRepository = habitRepository;
        this.habitLogRepository = habitLogRepository;
    }

    public HabitLog incrementProgress(UUID actorUserId, UUID habitId, LocalDate date, String note) {
        Habit habit = habitRepository.findById(habitId)
                .orElseThrow(() -> new IllegalArgumentException("Habit tidak ditemukan"));
        if (!habit.userId().equals(actorUserId)) {
            throw new SecurityException("Anda tidak berhak mencatat progres habit pengguna lain");
        }
        LocalDate targetDate = date == null ? LocalDate.now() : date;
        Optional<HabitLog> existingOpt = habitLogRepository.findByHabitIdAndDate(habitId, targetDate);

        if (existingOpt.isPresent()) {
            HabitLog existing = existingOpt.get();
            HabitLog updated = new HabitLog(
                    existing.id(),
                    existing.habitId(),
                    existing.userId(),
                    existing.logDate(),
                    existing.completedCount() + 1,
                    (note != null && !note.isBlank()) ? note.trim() : existing.note(),
                    existing.createdAt()
            );
            return habitLogRepository.save(updated);
        } else {
            HabitLog created = new HabitLog(
                    UUID.randomUUID(),
                    habitId,
                    actorUserId,
                    targetDate,
                    1,
                    note == null ? "" : note.trim(),
                    Instant.now()
            );
            return habitLogRepository.save(created);
        }
    }

    public void decrementProgress(UUID actorUserId, UUID habitId, LocalDate date) {
        Habit habit = habitRepository.findById(habitId)
                .orElseThrow(() -> new IllegalArgumentException("Habit tidak ditemukan"));
        if (!habit.userId().equals(actorUserId)) {
            throw new SecurityException("Anda tidak berhak mengubah progres habit pengguna lain");
        }
        LocalDate targetDate = date == null ? LocalDate.now() : date;
        Optional<HabitLog> existingOpt = habitLogRepository.findByHabitIdAndDate(habitId, targetDate);
        if (existingOpt.isEmpty()) {
            return;
        }
        HabitLog existing = existingOpt.get();
        if (existing.completedCount() <= 1) {
            habitLogRepository.deleteById(existing.id());
        } else {
            habitLogRepository.save(new HabitLog(
                    existing.id(),
                    existing.habitId(),
                    existing.userId(),
                    existing.logDate(),
                    existing.completedCount() - 1,
                    existing.note(),
                    existing.createdAt()
            ));
        }
    }

    public List<HabitLog> getLogsForHabit(UUID habitId) {
        return habitLogRepository.findByHabitIdOrderByLogDateDesc(habitId);
    }
}
