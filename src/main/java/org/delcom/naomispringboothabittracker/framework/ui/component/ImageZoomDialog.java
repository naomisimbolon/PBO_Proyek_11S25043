package org.delcom.naomispringboothabittracker.framework.ui.component;

import com.vaadin.flow.component.button.Button;
import com.vaadin.flow.component.dialog.Dialog;
import com.vaadin.flow.component.html.H3;
import com.vaadin.flow.component.html.Image;
import com.vaadin.flow.component.orderedlayout.FlexComponent;
import com.vaadin.flow.component.orderedlayout.HorizontalLayout;
import com.vaadin.flow.component.orderedlayout.VerticalLayout;

public class ImageZoomDialog extends Dialog {

    public ImageZoomDialog(String title, String imageUrl) {
        setWidth("min(720px, 92vw)");
        setCloseOnEsc(true);
        setCloseOnOutsideClick(true);

        H3 heading = new H3(title == null || title.isBlank() ? "Pratinjau Gambar" : title);
        heading.getStyle().set("margin", "0");

        Button closeBtn = new Button("Tutup", e -> close());
        HorizontalLayout header = new HorizontalLayout(heading, closeBtn);
        header.setWidthFull();
        header.setJustifyContentMode(FlexComponent.JustifyContentMode.BETWEEN);
        header.setAlignItems(FlexComponent.Alignment.CENTER);

        Image fullImage = new Image(imageUrl, title);
        fullImage.setWidthFull();
        fullImage.getStyle()
                .set("max-height", "72vh")
                .set("object-fit", "contain")
                .set("border-radius", "8px");

        VerticalLayout content = new VerticalLayout(header, fullImage);
        content.setPadding(false);
        content.setSpacing(true);
        add(content);
    }
}
