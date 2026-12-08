package org.delcom.naomispringboothabittracker.domain.model;

public record HabitSuggestion(
        String title,
        String description,
        String category,
        HabitFrequency frequency,
        int targetCount
) {}
