package org.delcom.naomispringboothabittracker.framework.ui.view;

import org.delcom.naomispringboothabittracker.framework.ui.Landmarks;
import com.vaadin.flow.component.button.Button;
import com.vaadin.flow.component.button.ButtonVariant;
import com.vaadin.flow.component.html.H2;
import com.vaadin.flow.component.html.Image;
import com.vaadin.flow.component.html.Span;
import com.vaadin.flow.component.notification.Notification;
import com.vaadin.flow.component.orderedlayout.VerticalLayout;
import com.vaadin.flow.component.textfield.TextArea;
import com.vaadin.flow.component.textfield.TextField;
import com.vaadin.flow.component.upload.Upload;
import com.vaadin.flow.router.BeforeEnterEvent;
import com.vaadin.flow.router.BeforeEnterObserver;
import com.vaadin.flow.router.PageTitle;
import com.vaadin.flow.router.Route;
import com.vaadin.flow.server.streams.UploadHandler;
import org.delcom.naomispringboothabittracker.domain.model.AuthSession;
import org.delcom.naomispringboothabittracker.domain.model.User;
import org.delcom.naomispringboothabittracker.framework.security.SessionManager;
import org.delcom.naomispringboothabittracker.framework.ui.MainLayout;
import org.delcom.naomispringboothabittracker.framework.ui.component.ImageZoomDialog;
import org.delcom.naomispringboothabittracker.usecase.UserProfileUseCase;

@Route(value = "profile", layout = MainLayout.class)
@PageTitle("Profil Saya | Naomi Habit Tracker")
public class ProfileView extends VerticalLayout implements BeforeEnterObserver {

    private final SessionManager sessionManager;
    private final UserProfileUseCase profileUseCase;

    private final TextField nameField = new TextField("Nama Lengkap");
    private final TextField usernameField = new TextField("Username");
    private final TextArea bioField = new TextArea("Bio Singkat");
    private final Image avatarPreview = new Image();
    private final Span roleLabel = new Span();

    public ProfileView(SessionManager sessionManager, UserProfileUseCase profileUseCase) {
        this.sessionManager = sessionManager;
        this.profileUseCase = profileUseCase;

        addClassName("panel");
        roleLabel.addClassNames("chip", "chip-cat");
        setMaxWidth("680px");
        Landmarks.main(this);
        setMargin(true);
        setSpacing(true);

        H2 heading = new H2("Profil Pengguna");
        heading.getStyle().set("margin", "0");
        heading.addClassName("page-title");

        avatarPreview.setWidth("88px");
        avatarPreview.setHeight("88px");
        avatarPreview.getStyle().set("border-radius", "50%").set("object-fit", "cover").set("cursor", "zoom-in");
        avatarPreview.addClassName("avatar-ring");
        avatarPreview.setVisible(false);
        avatarPreview.addClickListener(e -> {
            if (avatarPreview.getSrc() != null && !avatarPreview.getSrc().isBlank()) {
                new ImageZoomDialog("Foto Profil", avatarPreview.getSrc()).open();
            }
        });

        usernameField.setReadOnly(true);
        usernameField.setWidthFull();
        nameField.setWidthFull();
        bioField.setWidthFull();

        Upload avatarUpload = new Upload(UploadHandler.inMemory((metadata, data) -> {
            AuthSession session = sessionManager.getCurrentSession().orElse(null);
            if (session == null) return;
            try {
                AuthSession updated = profileUseCase.uploadAvatar(session.userId(), metadata.fileName(), data);
                sessionManager.setSession(updated);
                getUI().ifPresent(ui -> ui.access(() -> {
                    avatarPreview.setSrc(updated.avatarUrl());
                    avatarPreview.setVisible(true);
                    Notification.show("Foto profil diperbarui", 2500, Notification.Position.TOP_END);
                }));
            } catch (Exception ex) {
                getUI().ifPresent(ui -> ui.access(() -> Notification.show(ex.getMessage(), 3500, Notification.Position.TOP_END)));
            }
        }));
        avatarUpload.setAcceptedFileTypes("image/png", "image/jpeg", "image/webp");
        avatarUpload.setMaxFileSize(5 * 1024 * 1024);

        Button saveBtn = new Button("Simpan Profil", e -> {
            AuthSession session = sessionManager.getCurrentSession().orElse(null);
            if (session == null) return;
            try {
                AuthSession updated = profileUseCase.updateProfile(session.userId(), nameField.getValue(), bioField.getValue());
                sessionManager.setSession(updated);
                Notification.show("Profil disimpan", 2500, Notification.Position.TOP_END);
            } catch (Exception ex) {
                Notification.show(ex.getMessage(), 3500, Notification.Position.TOP_END);
            }
        });
        saveBtn.addThemeVariants(ButtonVariant.LUMO_PRIMARY);

        add(heading, roleLabel, avatarPreview, avatarUpload, nameField, usernameField, bioField, saveBtn);
    }

    @Override
    public void beforeEnter(BeforeEnterEvent event) {
        AuthSession session = sessionManager.getCurrentSession().orElse(null);
        if (session == null) {
            event.rerouteTo(LoginView.class);
            return;
        }
        User user = profileUseCase.getProfile(session.userId());
        roleLabel.setText("Peran Akun: " + user.role().name());
        nameField.setValue(user.name());
        usernameField.setValue(user.username());
        bioField.setValue(user.bio() == null ? "" : user.bio());
        if (user.avatarUrl() != null && !user.avatarUrl().isBlank()) {
            avatarPreview.setSrc(user.avatarUrl());
            avatarPreview.setVisible(true);
        }
    }
}
