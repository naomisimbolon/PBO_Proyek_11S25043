package org.delcom.naomispringboothabittracker.domain.model;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record HabitLog(
        UUID id,
        UUID habitId,
        UUID userId,
        LocalDate logDate,
        int completedCount,
        String note,
        Instant createdAt
) {}
