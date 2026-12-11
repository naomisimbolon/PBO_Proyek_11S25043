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

@Route("login")
@PageTitle("Masuk | Naomi Habit Tracker")
public class LoginView extends VerticalLayout {

    public LoginView(AuthUseCase authUseCase, SessionManager sessionManager) {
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

        H1 heading = new H1("Masuk ke Habit Tracker");
        heading.getStyle().set("margin", "0");
        heading.addClassName("page-title");
        Paragraph desc = new Paragraph("Masuk dengan username dan kata sandi akun Anda.");
        desc.getStyle().set("margin", "0").set("color", "var(--lumo-secondary-text-color)");

        TextField usernameField = new TextField("Username");
        usernameField.setPlaceholder("admin");
        usernameField.setWidthFull();
        PasswordField passwordField = new PasswordField("Kata Sandi");
        passwordField.setWidthFull();

        Button loginBtn = new Button("Masuk", e -> {
            try {
                AuthSession session = authUseCase.login(usernameField.getValue(), passwordField.getValue());
                sessionManager.setSession(session);
                getUI().ifPresent(ui -> ui.navigate(HabitDashboardView.class));
            } catch (Exception ex) {
                Notification.show(ex.getMessage(), 3500, Notification.Position.TOP_END);
            }
        });
        loginBtn.addThemeVariants(ButtonVariant.LUMO_PRIMARY);
        loginBtn.setWidthFull();
        loginBtn.setId("login-submit");

        // Alat uji mengisi form lewat ID ini, jadi ID dipasang pada <input> aslinya
        setInputId(usernameField, "login-username");
        setInputId(passwordField, "login-password");

        RouterLink registerLink = new RouterLink("Belum punya akun? Daftar di sini", RegisterView.class);

        com.vaadin.flow.component.html.Span brandMark = new com.vaadin.flow.component.html.Span("🌿 Naomi Habit Tracker");
        brandMark.addClassName("brand-mark");
        card.add(brandMark, heading, desc, usernameField, passwordField, loginBtn, registerLink);
        add(card);
    }

    private static void setInputId(com.vaadin.flow.component.Component field, String id) {
        field.getElement().executeJs(
                "const field = this;"
                + "customElements.whenDefined(field.localName).then(() => {"
                + "  const input = field.querySelector('input');"
                + "  const label = field.querySelector('label');"
                + "  if (input) input.id = $0;"
                + "  if (input && label) label.htmlFor = $0;"
                + "});", id);
    }
}
