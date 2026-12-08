package org.delcom.naomispringboothabittracker.domain.model;

public enum HabitFrequency {
    DAILY("Harian"),
    WEEKLY("Mingguan");

    private final String label;

    HabitFrequency(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
