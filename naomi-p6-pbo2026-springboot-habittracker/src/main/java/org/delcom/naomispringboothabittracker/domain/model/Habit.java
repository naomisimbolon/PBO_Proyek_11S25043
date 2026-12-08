package org.delcom.naomispringboothabittracker.domain.model;

import java.time.Instant;
import java.util.UUID;

public record Habit(
        UUID id,
        UUID userId,
        String title,
        String description,
        String category,
        HabitFrequency frequency,
        int targetCount,
        String coverImageUrl,
        Instant createdAt,
        Instant updatedAt
) {
    public Habit withDetails(
            String newTitle,
            String newDescription,
            String newCategory,
            HabitFrequency newFrequency,
            int newTargetCount,
            String newCoverImageUrl,
            Instant now
    ) {
        return new Habit(
                id,
                userId,
                newTitle,
                newDescription,
                newCategory,
                newFrequency,
                Math.max(1, newTargetCount),
                newCoverImageUrl,
                createdAt,
                now
        );
    }
}
