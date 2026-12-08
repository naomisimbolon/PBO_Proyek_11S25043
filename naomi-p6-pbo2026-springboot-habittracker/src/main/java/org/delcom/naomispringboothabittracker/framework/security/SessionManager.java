package org.delcom.naomispringboothabittracker.framework.security;

import com.vaadin.flow.server.VaadinSession;
import org.delcom.naomispringboothabittracker.domain.model.AuthSession;
import org.springframework.stereotype.Component;

import java.util.Optional;

@Component
public class SessionManager {

    private static final String SESSION_KEY = "AUTH_SESSION";

    public void setSession(AuthSession session) {
        VaadinSession vaadinSession = VaadinSession.getCurrent();
        if (vaadinSession != null) {
            vaadinSession.setAttribute(SESSION_KEY, session);
        }
    }

    public Optional<AuthSession> getCurrentSession() {
        VaadinSession vaadinSession = VaadinSession.getCurrent();
        if (vaadinSession == null) {
            return Optional.empty();
        }
        Object attr = vaadinSession.getAttribute(SESSION_KEY);
        if (attr instanceof AuthSession session) {
            return Optional.of(session);
        }
        return Optional.empty();
    }

    public boolean isAuthenticated() {
        return getCurrentSession().isPresent();
    }

    public void logout() {
        VaadinSession vaadinSession = VaadinSession.getCurrent();
        if (vaadinSession != null) {
            vaadinSession.setAttribute(SESSION_KEY, null);
            vaadinSession.close();
        }
    }
}
