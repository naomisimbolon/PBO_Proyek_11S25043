package org.delcom.naomispringboothabittracker.domain.util;

import org.delcom.naomispringboothabittracker.domain.model.Habit;
import org.delcom.naomispringboothabittracker.domain.model.HabitFrequency;
import org.delcom.naomispringboothabittracker.domain.model.HabitLog;
import org.delcom.naomispringboothabittracker.domain.model.HabitWithProgress;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

public final class StreakCalculator {

    private StreakCalculator() {
    }

    public static HabitWithProgress evaluate(Habit habit, List<HabitLog> logs, LocalDate today) {
        Map<LocalDate, Integer> dailyTotals = new HashMap<>();
        for (HabitLog log : logs) {
            dailyTotals.merge(log.logDate(), log.completedCount(), Integer::sum);
        }

        int todayCount = dailyTotals.getOrDefault(today, 0);
        int target = Math.max(1, habit.targetCount());

        if (habit.frequency() == HabitFrequency.DAILY) {
            boolean completedToday = todayCount >= target;
            int currentStreak = computeDailyCurrentStreak(dailyTotals, target, today);
            int bestStreak = Math.max(currentStreak, computeDailyBestStreak(dailyTotals, target));
            return new HabitWithProgress(
                    habit,
                    todayCount,
                    todayCount,
                    completedToday,
                    completedToday,
                    currentStreak,
                    bestStreak
            );
        } else {
            LocalDate currentWeekStart = weekStart(today);
            Map<LocalDate, Integer> weeklyTotals = new HashMap<>();
            for (Map.Entry<LocalDate, Integer> entry : dailyTotals.entrySet()) {
                weeklyTotals.merge(weekStart(entry.getKey()), entry.getValue(), Integer::sum);
            }
            int weekCount = weeklyTotals.getOrDefault(currentWeekStart, 0);
            boolean weekMet = weekCount >= target;
            boolean completedToday = todayCount > 0 || weekMet;
            int currentStreak = computeWeeklyCurrentStreak(weeklyTotals, target, currentWeekStart);
            int bestStreak = Math.max(currentStreak, computeWeeklyBestStreak(weeklyTotals, target));
            return new HabitWithProgress(
                    habit,
                    todayCount,
                    weekCount,
                    completedToday,
                    weekMet,
                    currentStreak,
                    bestStreak
            );
        }
    }

    private static int computeDailyCurrentStreak(Map<LocalDate, Integer> totals, int target, LocalDate today) {
        LocalDate cursor = totals.getOrDefault(today, 0) >= target ? today : today.minusDays(1);
        int streak = 0;
        while (totals.getOrDefault(cursor, 0) >= target) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    private static int computeDailyBestStreak(Map<LocalDate, Integer> totals, int target) {
        TreeSet<LocalDate> metDays = new TreeSet<>();
        for (Map.Entry<LocalDate, Integer> e : totals.entrySet()) {
            if (e.getValue() >= target) {
                metDays.add(e.getKey());
            }
        }
        int best = 0;
        int run = 0;
        LocalDate prev = null;
        for (LocalDate day : metDays) {
            if (prev != null && prev.plusDays(1).equals(day)) {
                run++;
            } else {
                run = 1;
            }
            best = Math.max(best, run);
            prev = day;
        }
        return best;
    }

    private static int computeWeeklyCurrentStreak(Map<LocalDate, Integer> weeklyTotals, int target, LocalDate currentWeek) {
        LocalDate cursor = weeklyTotals.getOrDefault(currentWeek, 0) >= target
                ? currentWeek
                : currentWeek.minusWeeks(1);
        int streak = 0;
        while (weeklyTotals.getOrDefault(cursor, 0) >= target) {
            streak++;
            cursor = cursor.minusWeeks(1);
        }
        return streak;
    }

    private static int computeWeeklyBestStreak(Map<LocalDate, Integer> weeklyTotals, int target) {
        TreeSet<LocalDate> metWeeks = new TreeSet<>();
        for (Map.Entry<LocalDate, Integer> e : weeklyTotals.entrySet()) {
            if (e.getValue() >= target) {
                metWeeks.add(e.getKey());
            }
        }
        int best = 0;
        int run = 0;
        LocalDate prev = null;
        for (LocalDate week : metWeeks) {
            if (prev != null && prev.plusWeeks(1).equals(week)) {
                run++;
            } else {
                run = 1;
            }
            best = Math.max(best, run);
            prev = week;
        }
        return best;
    }

    private static LocalDate weekStart(LocalDate date) {
        return date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }
}
