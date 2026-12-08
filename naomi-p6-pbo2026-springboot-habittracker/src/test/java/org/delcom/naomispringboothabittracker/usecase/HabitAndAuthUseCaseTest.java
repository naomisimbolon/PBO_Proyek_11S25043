package org.delcom.naomispringboothabittracker.usecase;

import org.delcom.naomispringboothabittracker.adapter.persistence.inmemory.InMemoryHabitLogRepository;
import org.delcom.naomispringboothabittracker.adapter.persistence.inmemory.InMemoryHabitRepository;
import org.delcom.naomispringboothabittracker.adapter.persistence.inmemory.InMemoryUserRepository;
import org.delcom.naomispringboothabittracker.domain.model.*;
import org.delcom.naomispringboothabittracker.domain.port.AiHabitGeneratorPort;
import org.delcom.naomispringboothabittracker.domain.port.FileStoragePort;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class HabitAndAuthUseCaseTest {

    private AuthUseCase authUseCase;
    private UserProfileUseCase profileUseCase;
    private HabitUseCase habitUseCase;
    private HabitLogUseCase habitLogUseCase;
    private AiHabitGeneratorUseCase aiUseCase;

    @BeforeEach
    void setUp() {
        InMemoryUserRepository userRepo = new InMemoryUserRepository();
        InMemoryHabitRepository habitRepo = new InMemoryHabitRepository();
        InMemoryHabitLogRepository logRepo = new InMemoryHabitLogRepository();
        FileStoragePort dummyStorage = (folder, filename, bytes) -> "/uploads/" + folder + "/" + filename;
        AiHabitGeneratorPort stubAi = prompt -> List.of(
                new HabitSuggestion("Minum Air 2L", "Minum 8 gelas air per hari", "Kesehatan", HabitFrequency.DAILY, 2),
                new HabitSuggestion("Lari Pagi", "Jogging ringan 3x seminggu", "Kesehatan", HabitFrequency.WEEKLY, 3)
        );

        authUseCase = new AuthUseCase(userRepo);
        profileUseCase = new UserProfileUseCase(userRepo, dummyStorage);
        habitUseCase = new HabitUseCase(habitRepo, logRepo, dummyStorage);
        habitLogUseCase = new HabitLogUseCase(habitRepo, logRepo);
        aiUseCase = new AiHabitGeneratorUseCase(stubAi, habitUseCase);
    }

    @Test
    void shouldRegisterLoginAndEnforceAdminReadOnlyAccess() {
        authUseCase.seedRootAdmin("Administrator", "admin", "admin123");
        AuthSession admin = authUseCase.login("admin", "admin123");
        assertEquals(UserRole.ADMIN, admin.role());

        AuthSession user = authUseCase.register("Naomi", "naomi", "password123");
        assertEquals(UserRole.USER, user.role());

        Habit userHabit = habitUseCase.createHabit(user.userId(), "Baca Buku", "20 halaman", "Belajar", HabitFrequency.DAILY, 1, null);
        Habit adminHabit = habitUseCase.createHabit(admin.userId(), "Review PR", "Review kode", "Produktivitas", HabitFrequency.DAILY, 1, null);

        assertEquals(1, habitUseCase.listMyHabits(admin.userId(), HabitStatusFilter.ALL, null, null, LocalDate.now()).size());
        assertEquals(adminHabit.id(), habitUseCase.listMyHabits(admin.userId(), HabitStatusFilter.ALL, null, null, LocalDate.now()).getFirst().habit().id());

        // Admin can read user's habits
        List<HabitWithProgress> inspected = habitUseCase.listUserHabitsReadOnly(admin, user.userId(), HabitStatusFilter.ALL, LocalDate.now());
        assertEquals(1, inspected.size());
        assertEquals("Baca Buku", inspected.getFirst().habit().title());

        // Admin cannot mutate user's habit
        assertThrows(SecurityException.class, () -> habitUseCase.deleteHabit(admin.userId(), userHabit.id()));
        // Regular user cannot list all users
        assertThrows(SecurityException.class, () -> profileUseCase.listAllUsers(user));
    }

    @Test
    void shouldTrackStreakFilterStatusAndSortNewestFirst() throws InterruptedException {
        AuthSession user = authUseCase.register("Naomi", "naomi2", "password123");
        LocalDate today = LocalDate.of(2026, 5, 10);

        Habit older = habitUseCase.createHabit(user.userId(), "Habit Lama", "Desc", "Umum", HabitFrequency.DAILY, 1, null);
        Thread.sleep(5);
        Habit newer = habitUseCase.createHabit(user.userId(), "Habit Baru", "Desc", "Belajar", HabitFrequency.DAILY, 1, null);

        habitLogUseCase.incrementProgress(user.userId(), older.id(), today.minusDays(2), "");
        habitLogUseCase.incrementProgress(user.userId(), older.id(), today.minusDays(1), "");
        habitLogUseCase.incrementProgress(user.userId(), older.id(), today, "");

        List<HabitWithProgress> all = habitUseCase.listMyHabits(user.userId(), HabitStatusFilter.ALL, null, null, today);
        assertEquals(2, all.size());
        assertEquals(newer.id(), all.get(0).habit().id());
        assertEquals(older.id(), all.get(1).habit().id());
        assertEquals(3, all.get(1).currentStreak());

        List<HabitWithProgress> doneToday = habitUseCase.listMyHabits(user.userId(), HabitStatusFilter.DONE_TODAY, null, null, today);
        assertEquals(1, doneToday.size());
        assertEquals(older.id(), doneToday.getFirst().habit().id());

        List<HabitWithProgress> notDoneToday = habitUseCase.listMyHabits(user.userId(), HabitStatusFilter.NOT_DONE_TODAY, null, null, today);
        assertEquals(1, notDoneToday.size());
        assertEquals(newer.id(), notDoneToday.getFirst().habit().id());
    }

    @Test
    void shouldGenerateAiPreviewAndSaveSelectedHabits() {
        AuthSession user = authUseCase.register("Naomi", "naomi3", "password123");
        List<HabitSuggestion> preview = aiUseCase.generatePreview("Saya ingin hidup sehat");
        assertEquals(2, preview.size());

        List<Habit> saved = aiUseCase.saveSelectedSuggestions(user.userId(), List.of(preview.getFirst()));
        assertEquals(1, saved.size());
        assertEquals("Minum Air 2L", saved.getFirst().title());
        assertFalse(Instant.now().isBefore(saved.getFirst().createdAt()));
    }
}
