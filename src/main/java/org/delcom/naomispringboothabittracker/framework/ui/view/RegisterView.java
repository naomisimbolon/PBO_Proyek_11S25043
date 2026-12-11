package org.delcom.naomispringboothabittracker.framework.ui.view;

import com.vaadin.flow.component.button.Button;
import com.vaadin.flow.component.button.ButtonVariant;
import com.vaadin.flow.component.html.H1;
import com.vaadin.flow.component.html.Paragraph;
import com.vaadin.flow.component.notification.Notification;
import com.vaadin.flow.component.orderedlayout.VerticalLayout;
import com.vaadin.flow.component.textfield.PasswordField;
import com.vaadin.flow.component.textfield.TextField;
import com.vaadin.flow.router.PageTitle;
import org.delcom.naomispringboothabittracker.framework.ui.Landmarks;
import com.vaadin.flow.router.Route;
import com.vaadin.flow.router.RouterLink;
import org.delcom.naomispringboothabittracker.domain.model.AuthSession;
import org.delcom.naomispringboothabittracker.framework.security.SessionManager;
import org.delcom.naomispringboothabittracker.usecase.AuthUseCase;

@Route("register")
@PageTitle("Daftar | Naomi Habit Tracker")
public class RegisterView extends VerticalLayout {

    public RegisterView(AuthUseCase authUseCase, SessionManager sessionManager) {
        setSizeFull();
        Landmarks.main(this);
        addClassName("auth-page");
        setAlignItems(Alignment.CENTER);
        setJustifyContentMode(JustifyContentMode.CENTER);

        VerticalLayout card = new VerticalLayout();
        card.setWidth("min(420px, 92vw)");
        card.addClassNames("habit-card", "auth-card");
        card.setPadding(true);
        card.setSpacing(true);

        H1 heading = new H1("Buat Akun Baru");
        heading.getStyle().set("margin", "0");
        heading.addClassName("page-title");
        Paragraph desc = new Paragraph("Daftarkan username dan kata sandi pribadi Anda.");
        desc.getStyle().set("margin", "0").set("color", "var(--lumo-secondary-text-color)");

        TextField nameField = new TextField("Nama Lengkap");
        nameField.setWidthFull();
        TextField usernameField = new TextField("Username");
        usernameField.setWidthFull();
        PasswordField passwordField = new PasswordField("Kata Sandi (min. 6 karakter)");
        passwordField.setWidthFull();

        Button registerBtn = new Button("Daftar Sekarang", e -> {
            try {
                AuthSession session = authUseCase.register(
                        nameField.getValue(),
                        usernameField.getValue(),
                        passwordField.getValue()
                );
                sessionManager.setSession(session);
                Notification.show("Registrasi berhasil", 2500, Notification.Position.TOP_END);
                getUI().ifPresent(ui -> ui.navigate(HabitDashboardView.class));
            } catch (Exception ex) {
                Notification.show(ex.getMessage(), 3500, Notification.Position.TOP_END);
            }
        });
        registerBtn.addThemeVariants(ButtonVariant.LUMO_PRIMARY);
        registerBtn.setWidthFull();

        RouterLink loginLink = new RouterLink("Sudah memiliki akun? Masuk", LoginView.class);

        com.vaadin.flow.component.html.Span brandMark = new com.vaadin.flow.component.html.Span("🌿 Naomi Habit Tracker");
        brandMark.addClassName("brand-mark");
        card.add(brandMark, heading, desc, nameField, usernameField, passwordField, registerBtn, loginLink);
        add(card);
    }
}
