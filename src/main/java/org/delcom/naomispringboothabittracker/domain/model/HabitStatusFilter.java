package org.delcom.naomispringboothabittracker.domain.model;

public enum HabitStatusFilter {
    ALL("Semua"),
    NOT_DONE_TODAY("Belum Selesai Hari Ini"),
    DONE_TODAY("Sudah Selesai Hari Ini");

    private final String label;

    HabitStatusFilter(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}
