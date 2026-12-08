package org.delcom.naomispringboothabittracker.config;

import org.delcom.naomispringboothabittracker.adapter.ai.OpenAiHabitGeneratorAdapter;
import org.delcom.naomispringboothabittracker.adapter.persistence.jdbc.JdbcHabitLogRepository;
import org.delcom.naomispringboothabittracker.adapter.persistence.jdbc.JdbcHabitRepository;
import org.delcom.naomispringboothabittracker.adapter.persistence.jdbc.JdbcUserRepository;
import org.delcom.naomispringboothabittracker.adapter.storage.LocalFileStorageAdapter;
import org.delcom.naomispringboothabittracker.domain.port.*;
import org.delcom.naomispringboothabittracker.usecase.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class AppConfig {

    @Bean
    public UserRepository userRepository(JdbcTemplate jdbcTemplate) {
        return new JdbcUserRepository(jdbcTemplate);
    }

    @Bean
    public HabitRepository habitRepository(JdbcTemplate jdbcTemplate) {
        return new JdbcHabitRepository(jdbcTemplate);
    }

    @Bean
    public HabitLogRepository habitLogRepository(JdbcTemplate jdbcTemplate) {
        return new JdbcHabitLogRepository(jdbcTemplate);
    }

    @Bean
    public FileStoragePort fileStoragePort(@Value("${app.upload-dir:uploads}") String uploadDir) {
        return new LocalFileStorageAdapter(uploadDir);
    }

    @Bean
    public AiHabitGeneratorPort aiHabitGeneratorPort(
            @Value("${app.openai.api-key:}") String apiKey,
            @Value("${app.openai.base-url:https://api.openai.com/v1}") String baseUrl,
            @Value("${app.openai.model:gpt-4o-mini}") String model
    ) {
        return new OpenAiHabitGeneratorAdapter(apiKey, baseUrl, model);
    }

    @Bean
    public AuthUseCase authUseCase(UserRepository userRepository) {
        return new AuthUseCase(userRepository);
    }

    @Bean
    public UserProfileUseCase userProfileUseCase(UserRepository userRepository, FileStoragePort fileStoragePort) {
        return new UserProfileUseCase(userRepository, fileStoragePort);
    }

    @Bean
    public HabitUseCase habitUseCase(
            HabitRepository habitRepository,
            HabitLogRepository habitLogRepository,
            FileStoragePort fileStoragePort
    ) {
        return new HabitUseCase(habitRepository, habitLogRepository, fileStoragePort);
    }

    @Bean
    public HabitLogUseCase habitLogUseCase(
            HabitRepository habitRepository,
            HabitLogRepository habitLogRepository
    ) {
        return new HabitLogUseCase(habitRepository, habitLogRepository);
    }

    @Bean
    public AiHabitGeneratorUseCase aiHabitGeneratorUseCase(
            AiHabitGeneratorPort aiHabitGeneratorPort,
            HabitUseCase habitUseCase
    ) {
        return new AiHabitGeneratorUseCase(aiHabitGeneratorPort, habitUseCase);
    }

    @Bean
    public CommandLineRunner rootAdminSeeder(
            AuthUseCase authUseCase,
            @Value("${app.root.name:Administrator}") String rootName,
            @Value("${app.root.username:admin}") String rootUsername,
            @Value("${app.root.password:admin123}") String rootPassword
    ) {
        return args -> authUseCase.seedRootAdmin(rootName, rootUsername, rootPassword);
    }
}
