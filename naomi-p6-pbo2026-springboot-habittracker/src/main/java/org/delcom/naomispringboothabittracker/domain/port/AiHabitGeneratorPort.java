package org.delcom.naomispringboothabittracker.domain.port;

import org.delcom.naomispringboothabittracker.domain.model.HabitSuggestion;

import java.util.List;

public interface AiHabitGeneratorPort {
    List<HabitSuggestion> generateHabits(String prompt);
}
