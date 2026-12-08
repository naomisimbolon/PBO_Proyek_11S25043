package org.delcom.naomispringboothabittracker.usecase;

import org.delcom.naomispringboothabittracker.domain.model.Habit;
import org.delcom.naomispringboothabittracker.domain.model.HabitSuggestion;
import org.delcom.naomispringboothabittracker.domain.port.AiHabitGeneratorPort;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class AiHabitGeneratorUseCase {

    private final AiHabitGeneratorPort aiPort;
    private final HabitUseCase habitUseCase;

    public AiHabitGeneratorUseCase(AiHabitGeneratorPort aiPort, HabitUseCase habitUseCase) {
        this.aiPort = aiPort;
        this.habitUseCase = habitUseCase;
    }

    public List<HabitSuggestion> generatePreview(String prompt) {
        if (prompt == null || prompt.isBlank()) {
            throw new IllegalArgumentException("Prompt tujuan habit tidak boleh kosong");
        }
        return aiPort.generateHabits(prompt.trim());
    }

    public List<Habit> saveSelectedSuggestions(UUID userId, List<HabitSuggestion> selectedSuggestions) {
        if (selectedSuggestions == null || selectedSuggestions.isEmpty()) {
            throw new IllegalArgumentException("Pilih minimal satu rekomendasi habit untuk disimpan");
        }
        List<Habit> saved = new ArrayList<>();
        for (HabitSuggestion suggestion : selectedSuggestions) {
            saved.add(habitUseCase.createHabit(
                    userId,
                    suggestion.title(),
                    suggestion.description(),
                    suggestion.category(),
                    suggestion.frequency(),
                    suggestion.targetCount(),
                    null
            ));
        }
        return saved;
    }
}
