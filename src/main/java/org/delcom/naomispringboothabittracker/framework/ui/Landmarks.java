package org.delcom.naomispringboothabittracker.framework.ui;

import com.vaadin.flow.component.Component;

/** Menandai konten utama halaman agar ramah pembaca layar. */
public final class Landmarks {

    private Landmarks() {
    }

    public static void main(Component view) {
        view.getElement().setAttribute("role", "main");
        // Indikator koneksi bawaan Vaadin ada di luar landmark, jadikan live region
        view.getElement().executeJs(
                "document.querySelectorAll('vaadin-connection-indicator')"
                + ".forEach(el => el.setAttribute('aria-live', 'polite'));");
    }
}
