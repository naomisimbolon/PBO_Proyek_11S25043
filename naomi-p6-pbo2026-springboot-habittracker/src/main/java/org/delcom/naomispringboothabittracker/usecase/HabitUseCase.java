package org.delcom.naomispringboothabittracker.usecase;

import org.delcom.naomispringboothabittracker.domain.model.*;
import org.delcom.naomispringboothabittracker.domain.port.FileStoragePort;
import org.delcom.naomispringboothabittracker.domain.port.HabitLogRepository;
import org.delcom.naomispringboothabittracker.domain.port.HabitRepository;
import org.delcom.naomispringboothabittracker.domain.util.StreakCalculator;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

public class HabitUseCase {

    private final HabitRepository habitRepository;
    private final HabitLogRepository habitLogRepository;
    private final FileStoragePort fileStoragePort;

    public HabitUseCase(
            HabitRepository habitRepository,
            HabitLogRepository habitLogRepository,
            FileStoragePort fileStoragePort
    ) {
        this.habitRepository = habitRepository;
        this.habitLogRepository = habitLogRepository;
        this.fileStoragePort = fileStoragePort;
    }

    public Habit createHabit(
            UUID userId,
            String title,
            String description,
            String category,
            HabitFrequency frequency,
            int targetCount,
            String coverImageUrl
    ) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Judul habit wajib diisi");
        }
        Instant now = Instant.now();
        Habit habit = new Habit(
                UUID.randomUUID(),
                userId,
                title.trim(),
                description == null ? "" : description.trim(),
                (category == null || category.isBlank()) ? "Umum" : category.trim(),
                frequency == null ? HabitFrequency.DAILY : frequency,
                Math.max(1, targetCount),
                coverImageUrl,
                now,
                now
        );
        return habitRepository.save(habit);
    }

    public Habit updateHabit(
            UUID actorUserId,
            UUID habitId,
            String title,
            String description,
            String category,
            HabitFrequency frequency,
            int targetCount,
            String coverImageUrl
    ) {
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Judul habit wajib diisi");
        }
        Habit existing = habitRepository.findById(habitId)
                .orElseThrow(() -> new IllegalArgumentException("Habit tidak ditemukan"));
        if (!existing.userId().equals(actorUserId)) {
            throw new SecurityException("Anda tidak berhak mengubah habit milik pengguna lain");
        }
        Habit updated = existing.withDetails(
                title.trim(),
                description == null ? "" : description.trim(),
                (category == null || category.isBlank()) ? "Umum" : category.trim(),
                frequency == null ? HabitFrequency.DAILY : frequency,
                Math.max(1, targetCount),
                coverImageUrl,
                Instant.now()
        );
        return habitRepository.save(updated);
    }

    public void deleteHabit(UUID actorUserId, UUID habitId) {
        Habit existing = habitRepository.findById(habitId)
                .orElseThrow(() -> new IllegalArgumentException("Habit tidak ditemukan"));
        if (!existing.userId().equals(actorUserId)) {
            throw new SecurityException("Anda tidak berhak menghapus habit milik pengguna lain");
        }
        habitRepository.deleteById(habitId);
    }

    public String uploadCoverImage(String filename, byte[] bytes) {
        return fileStoragePort.storeImage("covers", filename, bytes);
    }

    public List<HabitWithProgress> listMyHabits(
            UUID userId,
            HabitStatusFilter statusFilter,
            HabitFrequency frequencyFilter,
            String searchKeyword,
            LocalDate today
    ) {
        return evaluateAndFilter(
                habitRepository.findByUserIdOrderByCreatedAtDesc(userId),
                statusFilter,
                frequencyFilter,
                searchKeyword,
                today
        );
    }

    public List<HabitWithProgress> listUserHabitsReadOnly(
            AuthSession actor,
            UUID targetUserId,
            HabitStatusFilter statusFilter,
            LocalDate today
    ) {
        if (actor == null || actor.role() != UserRole.ADMIN) {
            throw new SecurityException("Hanya Admin yang dapat melihat habit pengguna lain");
        }
        return evaluateAndFilter(
                habitRepository.findByUserIdOrderByCreatedAtDesc(targetUserId),
                statusFilter,
                null,
                null,
                today
        );
    }

    private List<HabitWithProgress> evaluateAndFilter(
            List<Habit> habitsNewestFirst,
            HabitStatusFilter statusFilter,
            HabitFrequency frequencyFilter,
            String searchKeyword,
            LocalDate today
    ) {
        String keyword = searchKeyword == null ? "" : searchKeyword.trim().toLowerCase(Locale.ROOT);
        HabitStatusFilter effectiveFilter = statusFilter == null ? HabitStatusFilter.ALL : statusFilter;

        return habitsNewestFirst.stream()
                .filter(h -> frequencyFilter == null || h.frequency() == frequencyFilter)
                .filter(h -> keyword.isEmpty()
                        || h.title().toLowerCase(Locale.ROOT).contains(keyword)
                        || h.category().toLowerCase(Locale.ROOT).contains(keyword))
                .map(h -> StreakCalculator.evaluate(h, habitLogRepository.findByHabitIdOrderByLogDateDesc(h.id()), today))
                .filter(item -> switch (effectiveFilter) {
                    case ALL -> true;
                    case DONE_TODAY -> item.completedToday();
                    case NOT_DONE_TODAY -> !item.completedToday();
                })
                .toList();
    }
}
