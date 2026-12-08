package org.delcom.naomispringboothabittracker.adapter.ai;

import org.delcom.naomispringboothabittracker.domain.model.HabitFrequency;
import org.delcom.naomispringboothabittracker.domain.model.HabitSuggestion;
import org.delcom.naomispringboothabittracker.domain.port.AiHabitGeneratorPort;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class OpenAiHabitGeneratorAdapter implements AiHabitGeneratorPort {

    private final String apiKey;
    private final String baseUrl;
    private final String model;
    private final HttpClient httpClient;
    private final JsonMapper jsonMapper;

    public OpenAiHabitGeneratorAdapter(String apiKey, String baseUrl, String model) {
        this.apiKey = apiKey == null ? "" : apiKey.trim();
        this.baseUrl = (baseUrl == null || baseUrl.isBlank())
                ? "https://api.openai.com/v1"
                : baseUrl.trim().replaceAll("/+$", "");
        this.model = (model == null || model.isBlank()) ? "gpt-4o-mini" : model.trim();
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
        this.jsonMapper = JsonMapper.builder().build();
    }

    @Override
    public List<HabitSuggestion> generateHabits(String prompt) {
        if (apiKey.isBlank() || apiKey.equals("your_openai_api_key_here")) {
            throw new IllegalStateException(
                    "OPENAI_API_KEY belum dikonfigurasi pada file .env. Atur kunci API OpenAI-compatible Anda terlebih dahulu."
            );
        }

        String systemPrompt = """
                Kamu adalah asisten perencana kebiasaan (Habit Tracker).
                Buat 3 hingga 5 rekomendasi habit terstruktur berdasarkan permintaan pengguna.
                Kembalikan HANYA JSON object dengan format persis:
                {
                  "habits": [
                    {
                      "title": "Judul singkat habit",
                      "description": "Langkah praktis pelaksanaan",
                      "category": "Kesehatan | Produktivitas | Belajar | Mindfulness | Keuangan",
                      "frequency": "DAILY atau WEEKLY",
                      "targetCount": 1
                    }
                  ]
                }
                """;

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", model);
        body.put("temperature", 0.7);
        body.put("response_format", Map.of("type", "json_object"));
        body.put("messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", prompt)
        ));

        String payload = jsonMapper.writeValueAsString(body);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(baseUrl + "/chat/completions"))
                .timeout(Duration.ofSeconds(45))
                .header("Authorization", "Bearer " + apiKey)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new IllegalStateException("Layanan AI mengembalikan status " + response.statusCode() + ": " + response.body());
            }

            JsonNode root = jsonMapper.readTree(response.body());
            String content = root.path("choices").path(0).path("message").path("content").asString("");
            if (content.isBlank()) {
                throw new IllegalStateException("Respons AI kosong");
            }
            String cleanJson = stripCodeFence(content);
            JsonNode parsed = jsonMapper.readTree(cleanJson);
            JsonNode habitsNode = parsed.has("habits") ? parsed.get("habits") : parsed;
            if (!habitsNode.isArray()) {
                throw new IllegalStateException("Format JSON dari AI tidak valid");
            }

            List<HabitSuggestion> suggestions = new ArrayList<>();
            for (JsonNode item : habitsNode) {
                String title = item.path("title").asString("").trim();
                if (title.isEmpty()) continue;
                String description = item.path("description").asString("").trim();
                String category = item.path("category").asString("Umum").trim();
                String freqRaw = item.path("frequency").asString("DAILY").trim().toUpperCase();
                HabitFrequency freq = "WEEKLY".equals(freqRaw) ? HabitFrequency.WEEKLY : HabitFrequency.DAILY;
                int target = Math.max(1, item.path("targetCount").asInt(1));
                suggestions.add(new HabitSuggestion(title, description, category, freq, target));
            }
            return suggestions;
        } catch (IOException e) {
            throw new IllegalStateException("Gagal terhubung ke endpoint OpenAI: " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Permintaan ke layanan AI terputus", e);
        }
    }

    private String stripCodeFence(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }
}
