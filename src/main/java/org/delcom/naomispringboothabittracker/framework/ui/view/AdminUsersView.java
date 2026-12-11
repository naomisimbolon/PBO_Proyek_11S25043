package org.delcom.naomispringboothabittracker.framework.ui.view;

import org.delcom.naomispringboothabittracker.framework.ui.Landmarks;
import com.vaadin.flow.component.grid.Grid;
import com.vaadin.flow.component.html.H2;
import com.vaadin.flow.component.html.H3;
import com.vaadin.flow.component.html.Paragraph;
import com.vaadin.flow.component.html.Span;
import com.vaadin.flow.component.orderedlayout.VerticalLayout;
import com.vaadin.flow.router.BeforeEnterEvent;
import com.vaadin.flow.router.BeforeEnterObserver;
import com.vaadin.flow.router.PageTitle;
import com.vaadin.flow.router.Route;
import org.delcom.naomispringboothabittracker.domain.model.*;
import org.delcom.naomispringboothabittracker.framework.security.SessionManager;
import org.delcom.naomispringboothabittracker.framework.ui.MainLayout;
import org.delcom.naomispringboothabittracker.usecase.HabitUseCase;
import org.delcom.naomispringboothabittracker.usecase.UserProfileUseCase;

import java.time.LocalDate;
import java.util.List;

@Route(value = "admin", layout = MainLayout.class)
@PageTitle("Panel Admin | Naomi Habit Tracker")
public class AdminUsersView extends VerticalLayout implements BeforeEnterObserver {

    private final SessionManager sessionManager;
    private final UserProfileUseCase userProfileUseCase;
    private final HabitUseCase habitUseCase;

    private final Grid<User> userGrid = new Grid<>(User.class, false);
    private final Grid<HabitWithProgress> habitGrid = new Grid<>(HabitWithProgress.class, false);
    private final Span selectedUserLabel = new Span("Pilih pengguna dari tabel untuk melihat daftar habit (Read-Only).");

    public AdminUsersView(
            SessionManager sessionManager,
            UserProfileUseCase userProfileUseCase,
            HabitUseCase habitUseCase
    ) {
        this.sessionManager = sessionManager;
        this.userProfileUseCase = userProfileUseCase;
        this.habitUseCase = habitUseCase;

        addClassName("panel");
        setMaxWidth("1080px");
        Landmarks.main(this);
        setMargin(true);
        setSpacing(true);

        H2 heading = new H2("Panel Admin — Inspeksi Pengguna");
        heading.getStyle().set("margin", "0");
        heading.addClassName("page-title");
        Paragraph note = new Paragraph("Admin dapat memantau data pengguna dan habit milik pengguna lain secara read-only.");
        note.getStyle().set("margin", "0").set("color", "var(--lumo-secondary-text-color)");

        userGrid.addColumn(User::name).setHeader("Nama");
        userGrid.addColumn(User::username).setHeader("Username");
        userGrid.addColumn(u -> u.role().name()).setHeader("Peran");
        userGrid.setHeight("260px");

        userGrid.asSingleSelect().addValueChangeListener(event -> {
            User target = event.getValue();
            AuthSession actor = sessionManager.getCurrentSession().orElse(null);
            if (target == null || actor == null) {
                habitGrid.setItems(List.of());
                return;
            }
            selectedUserLabel.setText("Habit milik: " + target.name() + " (@" + target.username() + ") — Mode Read-Only");
            List<HabitWithProgress> items = habitUseCase.listUserHabitsReadOnly(
                    actor, target.id(), HabitStatusFilter.ALL, LocalDate.now()
            );
            habitGrid.setItems(items);
        });

        H3 subHeading = new H3("Daftar Habit Pengguna Terpilih");
        habitGrid.addColumn(h -> h.habit().title()).setHeader("Judul Habit");
        habitGrid.addColumn(h -> h.habit().category()).setHeader("Kategori");
        habitGrid.addColumn(h -> h.habit().frequency().getLabel()).setHeader("Frekuensi");
        habitGrid.addColumn(h -> h.periodCount() + " / " + h.habit().targetCount()).setHeader("Progres Periode");
        habitGrid.addColumn(HabitWithProgress::currentStreak).setHeader("Streak");
        habitGrid.setHeight("300px");

        add(heading, note, userGrid, subHeading, selectedUserLabel, habitGrid);
    }

    @Override
    public void beforeEnter(BeforeEnterEvent event) {
        AuthSession session = sessionManager.getCurrentSession().orElse(null);
        if (session == null) {
            event.rerouteTo(LoginView.class);
            return;
        }
        if (!session.isAdmin()) {
            event.rerouteTo(HabitDashboardView.class);
            return;
        }
        userGrid.setItems(userProfileUseCase.listAllUsers(session));
    }
}
