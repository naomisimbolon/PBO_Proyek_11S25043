package org.delcom.naomispringboothabittracker.framework.ui.view;

import org.delcom.naomispringboothabittracker.framework.ui.Landmarks;
import com.vaadin.flow.component.button.Button;
import com.vaadin.flow.component.button.ButtonVariant;
import com.vaadin.flow.component.combobox.ComboBox;
import com.vaadin.flow.component.dialog.Dialog;
import com.vaadin.flow.component.html.*;
import com.vaadin.flow.component.notification.Notification;
import com.vaadin.flow.component.orderedlayout.FlexComponent;
import com.vaadin.flow.component.orderedlayout.HorizontalLayout;
import com.vaadin.flow.component.orderedlayout.VerticalLayout;
import com.vaadin.flow.component.textfield.IntegerField;
import com.vaadin.flow.component.textfield.TextArea;
import com.vaadin.flow.component.textfield.TextField;
import com.vaadin.flow.component.upload.Upload;
import com.vaadin.flow.router.*;
import com.vaadin.flow.server.streams.UploadHandler;
import org.delcom.naomispringboothabittracker.domain.model.*;
import org.delcom.naomispringboothabittracker.framework.security.SessionManager;
import org.delcom.naomispringboothabittracker.framework.ui.MainLayout;
import org.delcom.naomispringboothabittracker.framework.ui.component.AiHabitPreviewDialog;
import org.delcom.naomispringboothabittracker.framework.ui.component.ImageZoomDialog;
import org.delcom.naomispringboothabittracker.usecase.AiHabitGeneratorUseCase;
import org.delcom.naomispringboothabittracker.usecase.HabitLogUseCase;
import org.delcom.naomispringboothabittracker.usecase.HabitUseCase;

import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

@Route(value = "", layout = MainLayout.class)
@RouteAlias(value = "habits", layout = MainLayout.class)
@PageTitle("Dasbor Habit | Naomi Habit Tracker")
public class HabitDashboardView extends VerticalLayout implements BeforeEnterObserver {

    private final SessionManager sessionManager;
    private final HabitUseCase habitUseCase;
    private final HabitLogUseCase habitLogUseCase;
    private final AiHabitGeneratorUseCase aiUseCase;

    private final ComboBox<HabitStatusFilter> statusFilter = new ComboBox<>("Status Hari Ini");
    private final ComboBox<HabitFrequency> frequencyFilter = new ComboBox<>("Frekuensi");
    private final TextField searchField = new TextField("Cari Habit");
    private final VerticalLayout listContainer = new VerticalLayout();
    private final Span summaryStats = new Span();
    private final HorizontalLayout statTiles = new HorizontalLayout();

    public HabitDashboardView(
            SessionManager sessionManager,
            HabitUseCase habitUseCase,
            HabitLogUseCase habitLogUseCase,
            AiHabitGeneratorUseCase aiUseCase
    ) {
        this.sessionManager = sessionManager;
        this.habitUseCase = habitUseCase;
        this.habitLogUseCase = habitLogUseCase;
        this.aiUseCase = aiUseCase;

        setMaxWidth("1080px");
        Landmarks.main(this);
        setMargin(true);
        setSpacing(true);

        H2 heading = new H2("Dasbor Habit Saya");
        heading.getStyle().set("margin", "0");
        heading.addClassName("page-title");

        summaryStats.addClassName("tabular-num");
        summaryStats.addClassName("stats-caption");

        Button addHabitBtn = new Button("+ Tambah Habit", e -> openHabitEditor(null));
        addHabitBtn.addThemeVariants(ButtonVariant.LUMO_PRIMARY);

        Button aiBtn = new Button("✨ Generate AI", e -> {
            AuthSession session = sessionManager.getCurrentSession().orElse(null);
            if (session == null) return;
            new AiHabitPreviewDialog(session.userId(), aiUseCase, this::refreshList).open();
        });

        aiBtn.addClassName("ai-btn");
        HorizontalLayout headerActions = new HorizontalLayout(aiBtn, addHabitBtn);
        HorizontalLayout headerRow = new HorizontalLayout(new VerticalLayout(heading, summaryStats), headerActions);
        headerRow.setWidthFull();
        headerRow.setJustifyContentMode(FlexComponent.JustifyContentMode.BETWEEN);
        headerRow.setAlignItems(FlexComponent.Alignment.CENTER);

        statusFilter.setItems(HabitStatusFilter.values());
        statusFilter.setItemLabelGenerator(HabitStatusFilter::getLabel);
        statusFilter.setValue(HabitStatusFilter.ALL);
        statusFilter.addValueChangeListener(e -> refreshList());

        frequencyFilter.setItems(HabitFrequency.values());
        frequencyFilter.setItemLabelGenerator(HabitFrequency::getLabel);
        frequencyFilter.setClearButtonVisible(true);
        frequencyFilter.setPlaceholder("Semua Frekuensi");
        frequencyFilter.addValueChangeListener(e -> refreshList());

        searchField.setPlaceholder("Judul atau kategori...");
        searchField.setClearButtonVisible(true);
        searchField.addValueChangeListener(e -> refreshList());

        HorizontalLayout filterBar = new HorizontalLayout(statusFilter, frequencyFilter, searchField);
        filterBar.setWidthFull();
        filterBar.setAlignItems(FlexComponent.Alignment.END);
        filterBar.expand(searchField);

        listContainer.setPadding(false);
        listContainer.setSpacing(true);
        listContainer.setWidthFull();

        statTiles.setWidthFull();
        statTiles.setSpacing(true);
        add(headerRow, statTiles, filterBar, listContainer);
    }

    @Override
    public void beforeEnter(BeforeEnterEvent event) {
        if (!sessionManager.isAuthenticated()) {
            event.rerouteTo(LoginView.class);
            return;
        }
        refreshList();
    }

    private void refreshList() {
        AuthSession session = sessionManager.getCurrentSession().orElse(null);
        if (session == null) return;

        List<HabitWithProgress> items = habitUseCase.listMyHabits(
                session.userId(),
                statusFilter.getValue(),
                frequencyFilter.getValue(),
                searchField.getValue(),
                LocalDate.now()
        );

        long doneTodayCount = items.stream().filter(HabitWithProgress::completedToday).count();
        int topStreak = items.stream().mapToInt(HabitWithProgress::currentStreak).max().orElse(0);
        summaryStats.setText(String.format(
                "%d habit ditampilkan · %d selesai hari ini · Streak tertinggi %d",
                items.size(), doneTodayCount, topStreak
        ));
        statTiles.removeAll();
        statTiles.add(
                statTile(String.valueOf(items.size()), "Habit ditampilkan"),
                statTile(doneTodayCount + "/" + items.size(), "Selesai hari ini"),
                statTile("🔥 " + topStreak, "Streak tertinggi")
        );

        listContainer.removeAll();
        if (items.isEmpty()) {
            Paragraph empty = new Paragraph("Belum ada habit yang cocok. Tambahkan habit baru atau gunakan Generate AI.");
            empty.addClassName("empty-state");
            listContainer.add(empty);
            return;
        }

        for (HabitWithProgress item : items) {
            listContainer.add(buildHabitCard(session, item));
        }
    }

    private HorizontalLayout buildHabitCard(AuthSession session, HabitWithProgress item) {
        Habit habit = item.habit();
        HorizontalLayout card = new HorizontalLayout();
        card.addClassName("habit-card");
        card.setWidthFull();
        card.setAlignItems(FlexComponent.Alignment.CENTER);
        card.setJustifyContentMode(FlexComponent.JustifyContentMode.BETWEEN);

        HorizontalLayout left = new HorizontalLayout();
        left.setAlignItems(FlexComponent.Alignment.CENTER);

        if (habit.coverImageUrl() != null && !habit.coverImageUrl().isBlank()) {
            Image thumb = new Image(habit.coverImageUrl(), habit.title());
            thumb.addClassName("habit-cover-thumb");
            thumb.addClickListener(e -> new ImageZoomDialog(habit.title(), habit.coverImageUrl()).open());
            left.add(thumb);
        }

        Span titleSpan = new Span(habit.title());
        titleSpan.addClassName("habit-title");

        String periodUnit = habit.frequency() == HabitFrequency.DAILY ? "hari ini" : "minggu ini";
        Span catChip = new Span(habit.category());
        catChip.addClassNames("chip", "chip-cat");
        Span freqChip = new Span(habit.frequency().getLabel());
        freqChip.addClassNames("chip", "chip-freq");
        HorizontalLayout chipRow = new HorizontalLayout(catChip, freqChip);
        chipRow.setPadding(false);
        chipRow.setSpacing(false);
        chipRow.addClassName("chip-row");
        if (item.completedToday()) {
            Span doneChip = new Span("✓ Selesai");
            doneChip.addClassNames("chip", "chip-done");
            chipRow.add(doneChip);
        }

        double pct = habit.targetCount() <= 0 ? 0 : Math.min(100.0, item.periodCount() * 100.0 / habit.targetCount());
        Div track = new Div();
        track.addClassName("progress-track");
        Div fill = new Div();
        fill.addClassName("progress-fill");
        fill.getStyle().set("width", String.format(java.util.Locale.ROOT, "%.0f%%", pct));
        track.add(fill);

        Span metaSpan = new Span(String.format(
                "Progres %d/%d %s · Streak %d (terbaik %d)",
                item.periodCount(), habit.targetCount(), periodUnit, item.currentStreak(), item.bestStreak()
        ));
        metaSpan.addClassNames("tabular-num", "habit-meta");

        VerticalLayout textCol = new VerticalLayout(titleSpan, chipRow, track, metaSpan);
        textCol.setPadding(false);
        textCol.setSpacing(false);
        if (habit.description() != null && !habit.description().isBlank()) {
            Span descSpan = new Span(habit.description());
            descSpan.addClassName("habit-desc");
            textCol.add(descSpan);
        }

        left.add(textCol);

        Button logBtn = new Button("+1 Log", e -> {
            habitLogUseCase.incrementProgress(session.userId(), habit.id(), LocalDate.now(), "");
            refreshList();
        });
        logBtn.addThemeVariants(ButtonVariant.LUMO_PRIMARY);

        Button undoBtn = new Button("-1", e -> {
            habitLogUseCase.decrementProgress(session.userId(), habit.id(), LocalDate.now());
            refreshList();
        });

        undoBtn.addThemeVariants(ButtonVariant.LUMO_TERTIARY);
        Button editBtn = new Button("Edit", e -> openHabitEditor(habit));
        editBtn.addThemeVariants(ButtonVariant.LUMO_TERTIARY);
        Button deleteBtn = new Button("Hapus", e -> {
            habitUseCase.deleteHabit(session.userId(), habit.id());
            Notification.show("Habit dihapus", 2500, Notification.Position.TOP_END);
            refreshList();
        });
        deleteBtn.addThemeVariants(ButtonVariant.LUMO_ERROR, ButtonVariant.LUMO_TERTIARY);

        HorizontalLayout actions = new HorizontalLayout(logBtn, undoBtn, editBtn, deleteBtn);
        actions.setAlignItems(FlexComponent.Alignment.CENTER);

        card.add(left, actions);
        card.expand(left);
        return card;
    }

    private Div statTile(String value, String label) {
        Div tile = new Div();
        tile.addClassName("stat-tile");
        Span v = new Span(value);
        v.addClassName("stat-value");
        Span l = new Span(label);
        l.addClassName("stat-label");
        tile.add(v, l);
        return tile;
    }

    private void openHabitEditor(Habit existing) {
        AuthSession session = sessionManager.getCurrentSession().orElse(null);
        if (session == null) return;

        Dialog dialog = new Dialog();
        dialog.setWidth("min(520px, 94vw)");
        H3 titleHeading = new H3(existing == null ? "Buat Habit Baru" : "Edit Habit");
        titleHeading.getStyle().set("margin", "0");

        TextField titleField = new TextField("Judul Habit");
        titleField.setWidthFull();
        TextArea descField = new TextArea("Deskripsi");
        descField.setWidthFull();
        TextField categoryField = new TextField("Kategori");
        categoryField.setWidthFull();

        ComboBox<HabitFrequency> freqField = new ComboBox<>("Frekuensi");
        freqField.setItems(HabitFrequency.values());
        freqField.setItemLabelGenerator(HabitFrequency::getLabel);
        freqField.setValue(HabitFrequency.DAILY);

        IntegerField targetField = new IntegerField("Target per Periode");
        targetField.setMin(1);
        targetField.setValue(1);

        AtomicReference<String> uploadedCoverUrl = new AtomicReference<>(
                existing != null ? existing.coverImageUrl() : null
        );
        Span coverStatus = new Span(uploadedCoverUrl.get() != null ? "Cover terpasang" : "Cover opsional (belum dipilih)");

        Upload coverUpload = new Upload(UploadHandler.inMemory((metadata, data) -> {
            try {
                String url = habitUseCase.uploadCoverImage(metadata.fileName(), data);
                uploadedCoverUrl.set(url);
                getUI().ifPresent(ui -> ui.access(() -> coverStatus.setText("Cover terunggah: " + metadata.fileName())));
            } catch (Exception ex) {
                getUI().ifPresent(ui -> ui.access(() -> Notification.show(ex.getMessage(), 3500, Notification.Position.TOP_END)));
            }
        }));
        coverUpload.setAcceptedFileTypes("image/png", "image/jpeg", "image/webp");
        coverUpload.setMaxFileSize(5 * 1024 * 1024);

        if (existing != null) {
            titleField.setValue(existing.title());
            descField.setValue(existing.description() != null ? existing.description() : "");
            categoryField.setValue(existing.category());
            freqField.setValue(existing.frequency());
            targetField.setValue(existing.targetCount());
        }

        Button saveBtn = new Button("Simpan", e -> {
            try {
                if (existing == null) {
                    habitUseCase.createHabit(
                            session.userId(),
                            titleField.getValue(),
                            descField.getValue(),
                            categoryField.getValue(),
                            freqField.getValue(),
                            targetField.getValue() == null ? 1 : targetField.getValue(),
                            uploadedCoverUrl.get()
                    );
                } else {
                    habitUseCase.updateHabit(
                            session.userId(),
                            existing.id(),
                            titleField.getValue(),
                            descField.getValue(),
                            categoryField.getValue(),
                            freqField.getValue(),
                            targetField.getValue() == null ? 1 : targetField.getValue(),
                            uploadedCoverUrl.get()
                    );
                }
                dialog.close();
                refreshList();
            } catch (Exception ex) {
                Notification.show(ex.getMessage(), 3500, Notification.Position.TOP_END);
            }
        });
        saveBtn.addThemeVariants(ButtonVariant.LUMO_PRIMARY);

        Button cancelBtn = new Button("Batal", e -> dialog.close());
        HorizontalLayout btns = new HorizontalLayout(cancelBtn, saveBtn);
        btns.setJustifyContentMode(FlexComponent.JustifyContentMode.END);
        btns.setWidthFull();

        VerticalLayout form = new VerticalLayout(
                titleHeading, titleField, descField, categoryField,
                new HorizontalLayout(freqField, targetField),
                coverStatus, coverUpload, btns
        );
        form.setPadding(false);
        form.setSpacing(true);
        dialog.add(form);
        dialog.open();
    }
}
