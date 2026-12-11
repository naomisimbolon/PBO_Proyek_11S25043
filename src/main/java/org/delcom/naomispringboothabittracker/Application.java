package org.delcom.naomispringboothabittracker;

import com.vaadin.flow.component.page.AppShellConfigurator;
import com.vaadin.flow.server.AppShellSettings;
import com.vaadin.flow.theme.Theme;
import org.delcom.naomispringboothabittracker.framework.env.DotEnv;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@Theme("habit-emerald")
public class Application implements AppShellConfigurator {

    @Override
    public void configurePage(AppShellSettings settings) {
        settings.setPageTitle("Naomi Habit Tracker");
        settings.addMetaTag("description", "Naomi Habit Tracker: catat kebiasaan harian dan pantau progres serta streak Anda.");
    }

    public static void main(String[] args) {
        DotEnv.load();
        SpringApplication.run(Application.class, args);
    }
}
