package org.delcom.naomispringboothabittracker.domain.model;

public record HabitWithProgress(
        Habit habit,
        int todayCount,
        int periodCount,
        boolean completedToday,
        boolean periodTargetMet,
        int currentStreak,
        int bestStreak
) {}
