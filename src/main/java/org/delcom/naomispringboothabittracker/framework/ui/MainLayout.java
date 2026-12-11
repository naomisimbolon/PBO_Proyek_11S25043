package org.delcom.naomispringboothabittracker.framework.ui;

import com.vaadin.flow.component.applayout.AppLayout;
import com.vaadin.flow.component.applayout.DrawerToggle;
import com.vaadin.flow.component.button.Button;
import com.vaadin.flow.component.html.H1;
import com.vaadin.flow.component.html.Span;
import com.vaadin.flow.component.orderedlayout.FlexComponent;
import com.vaadin.flow.component.orderedlayout.HorizontalLayout;
import com.vaadin.flow.component.orderedlayout.VerticalLayout;
import com.vaadin.flow.router.RouterLink;
import org.delcom.naomispringboothabittracker.domain.model.AuthSession;
import org.delcom.naomispringboothabittracker.framework.security.SessionManager;
import org.delcom.naomispringboothabittracker.framework.ui.view.AdminUsersView;
import org.delcom.naomispringboothabittracker.framework.ui.view.HabitDashboardView;
import org.delcom.naomispringboothabittracker.framework.ui.view.LoginView;
import org.delcom.naomispringboothabittracker.framework.ui.view.ProfileView;

public class MainLayout extends AppLayout {

    public MainLayout(SessionManager sessionManager) {
        AuthSession session = sessionManager.getCurrentSession().orElse(null);

        DrawerToggle toggle = new DrawerToggle();
        H1 brand = new H1("🌿 Naomi Habit Tracker");
        brand.addClassName("app-brand");

        Span userLabel = new Span(session != null ? session.name() + " · " + session.role().name() : "");
        userLabel.addClassName("user-chip");

        Button logoutBtn = new Button("Keluar", e -> {
            sessionManager.logout();
            getUI().ifPresent(ui -> ui.navigate(LoginView.class));
        });

        logoutBtn.addClassName("logout-btn");
        HorizontalLayout rightActions = new HorizontalLayout(userLabel, logoutBtn);
        rightActions.setAlignItems(FlexComponent.Alignment.CENTER);

        HorizontalLayout navbar = new HorizontalLayout(toggle, brand, rightActions);
        navbar.setWidthFull();
        navbar.setAlignItems(FlexComponent.Alignment.CENTER);
        navbar.setJustifyContentMode(FlexComponent.JustifyContentMode.BETWEEN);
        navbar.getStyle().set("padding", "0 16px");
        navbar.getElement().setAttribute("role", "banner");
        addToNavbar(navbar);

        VerticalLayout navDrawer = new VerticalLayout();
        navDrawer.setPadding(true);
        navDrawer.setSpacing(true);

        navDrawer.add(navLink("🏠 Dasbor Habit", HabitDashboardView.class));
        navDrawer.add(navLink("👤 Profil Saya", ProfileView.class));
        if (session != null && session.isAdmin()) {
            navDrawer.add(navLink("🛡️ Panel Admin (Users)", AdminUsersView.class));
        }

        navDrawer.getElement().setAttribute("role", "navigation");
        addToDrawer(navDrawer);
    }

    private static RouterLink navLink(String text, Class<? extends com.vaadin.flow.component.Component> target) {
        RouterLink link = new RouterLink(text, target);
        link.addClassName("nav-link");
        return link;
    }
}
