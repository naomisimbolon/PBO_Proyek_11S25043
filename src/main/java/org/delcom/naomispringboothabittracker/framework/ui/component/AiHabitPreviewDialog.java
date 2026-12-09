package org.delcom.naomispringboothabittracker.framework.ui.component;

import com.vaadin.flow.component.button.Button;
import com.vaadin.flow.component.button.ButtonVariant;
import com.vaadin.flow.component.checkbox.Checkbox;
import com.vaadin.flow.component.combobox.ComboBox;
import com.vaadin.flow.component.dialog.Dialog;
import com.vaadin.flow.component.html.H3;
import com.vaadin.flow.component.html.Paragraph;
import com.vaadin.flow.component.notification.Notification;
import com.vaadin.flow.component.orderedlayout.FlexComponent;
import com.vaadin.flow.component.orderedlayout.HorizontalLayout;
import com.vaadin.flow.component.orderedlayout.VerticalLayout;
import com.vaadin.flow.component.textfield.IntegerField;
import com.vaadin.flow.component.textfield.TextArea;
import com.vaadin.flow.component.textfield.TextField;
import org.delcom.naomispringboothabittracker.domain.model.HabitFrequency;
import org.delcom.naomispringboothabittracker.domain.model.HabitSuggestion;
import org.delcom.naomispringboothabittracker.usecase.AiHabitGeneratorUseCase;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

public class AiHabitPreviewDialog extends Dialog {

    private static class EditableRow {
        Checkbox selected = new Checkbox(true);
        TextField title = new TextField("Judul");
        TextField category = new TextField("Kategori");
        ComboBox<HabitFrequency> frequency = new ComboBox<>("Frekuensi");
        IntegerField target = new IntegerField("Target");
        TextField description = new TextField("Deskripsi");
    }

    private final List<EditableRow> rows = new ArrayList<>();

    public AiHabitPreviewDialog(
            UUID userId,
            AiHabitGeneratorUseCase aiUseCase,
            Runnable onSavedCallback
    ) {
        setWidth("min(780px, 95vw)");
        setCloseOnEsc(true);

        H3 title = new H3("Generate Habit dengan AI");
        title.getStyle().set("margin", "0");

        Paragraph subtitle = new Paragraph("Tuliskan tujuan Anda, periksa pratinjau hasil AI, lalu simpan yang sesuai.");
        subtitle.getStyle().set("margin", "0").set("color", "var(--lumo-secondary-text-color)");

        TextArea promptField = new TextArea("Tujuan atau konteks kebiasaan Anda");
        promptField.setWidthFull();
        promptField.setPlaceholder("Contoh: Saya ingin rutin membaca buku teknis, olahraga ringan 3x seminggu, dan menjaga hidrasi.");

        VerticalLayout previewContainer = new VerticalLayout();
        previewContainer.setPadding(false);
        previewContainer.setSpacing(true);
        previewContainer.setWidthFull();

        Button saveBtn = new Button("Simpan ke Daftar Habit");
        saveBtn.addThemeVariants(ButtonVariant.LUMO_PRIMARY);
        saveBtn.setEnabled(false);

        Button generateBtn = new Button("Generate Preview", e -> {
            try {
                List<HabitSuggestion> suggestions = aiUseCase.generatePreview(promptField.getValue());
                rows.clear();
                previewContainer.removeAll();

                for (HabitSuggestion s : suggestions) {
                    EditableRow row = new EditableRow();
                    row.title.setValue(s.title());
                    row.title.setWidthFull();
                    row.category.setValue(s.category());
                    row.frequency.setItems(HabitFrequency.values());
                    row.frequency.setItemLabelGenerator(HabitFrequency::getLabel);
                    row.frequency.setValue(s.frequency());
                    row.target.setMin(1);
                    row.target.setValue(s.targetCount());
                    row.description.setValue(s.description());
                    row.description.setWidthFull();

                    HorizontalLayout top = new HorizontalLayout(row.selected, row.title, row.category);
                    top.setWidthFull();
                    top.setAlignItems(FlexComponent.Alignment.END);
                    top.expand(row.title);

                    HorizontalLayout bottom = new HorizontalLayout(row.frequency, row.target, row.description);
                    bottom.setWidthFull();
                    bottom.expand(row.description);

                    VerticalLayout card = new VerticalLayout(top, bottom);
                    card.addClassName("habit-card");
                    card.setPadding(true);
                    card.setSpacing(false);
                    previewContainer.add(card);
                    rows.add(row);
                }
                saveBtn.setEnabled(!rows.isEmpty());
            } catch (Exception ex) {
                Notification.show(ex.getMessage(), 4000, Notification.Position.TOP_END);
            }
        });
        generateBtn.addThemeVariants(ButtonVariant.LUMO_PRIMARY);

        saveBtn.addClickListener(e -> {
            List<HabitSuggestion> selected = rows.stream()
                    .filter(r -> Boolean.TRUE.equals(r.selected.getValue()))
                    .map(r -> new HabitSuggestion(
                            r.title.getValue(),
                            r.description.getValue(),
                            r.category.getValue(),
                            r.frequency.getValue() == null ? HabitFrequency.DAILY : r.frequency.getValue(),
                            r.target.getValue() == null ? 1 : r.target.getValue()
                    ))
                    .toList();
            try {
                aiUseCase.saveSelectedSuggestions(userId, selected);
                Notification.show(selected.size() + " habit berhasil disimpan", 3000, Notification.Position.TOP_END);
                close();
                onSavedCallback.run();
            } catch (Exception ex) {
                Notification.show(ex.getMessage(), 4000, Notification.Position.TOP_END);
            }
        });

        Button cancelBtn = new Button("Batal", e -> close());
        HorizontalLayout actions = new HorizontalLayout(cancelBtn, generateBtn, saveBtn);
        actions.setJustifyContentMode(FlexComponent.JustifyContentMode.END);
        actions.setWidthFull();

        VerticalLayout root = new VerticalLayout(title, subtitle, promptField, previewContainer, actions);
        root.setPadding(false);
        root.setSpacing(true);
        add(root);
    }
}
