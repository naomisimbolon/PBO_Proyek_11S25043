package org.delcom.naomispringboothabittracker.adapter.storage;

import org.delcom.naomispringboothabittracker.domain.port.FileStoragePort;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

public class LocalFileStorageAdapter implements FileStoragePort {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("png", "jpg", "jpeg", "webp", "gif");
    private final Path baseDir;

    public LocalFileStorageAdapter(String uploadDir) {
        this.baseDir = Path.of(uploadDir == null || uploadDir.isBlank() ? "uploads" : uploadDir)
                .toAbsolutePath()
                .normalize();
        try {
            Files.createDirectories(this.baseDir);
        } catch (IOException e) {
            throw new IllegalStateException("Gagal membuat direktori upload: " + this.baseDir, e);
        }
    }

    @Override
    public String storeImage(String folder, String originalFilename, byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            throw new IllegalArgumentException("File gambar kosong");
        }
        String safeFolder = (folder == null ? "misc" : folder.replaceAll("[^a-zA-Z0-9_-]", ""));
        String ext = extractExtension(originalFilename);
        if (!ALLOWED_EXTENSIONS.contains(ext)) {
            throw new IllegalArgumentException("Format gambar harus PNG, JPG, JPEG, WEBP, atau GIF");
        }

        Path targetDir = baseDir.resolve(safeFolder).normalize();
        if (!targetDir.startsWith(baseDir)) {
            throw new SecurityException("Jalur upload tidak valid");
        }
        try {
            Files.createDirectories(targetDir);
            String storedName = UUID.randomUUID() + "." + ext;
            Path destination = targetDir.resolve(storedName).normalize();
            if (!destination.startsWith(targetDir)) {
                throw new SecurityException("Jalur berkas tidak valid");
            }
            Files.write(destination, bytes);
            return "/uploads/" + safeFolder + "/" + storedName;
        } catch (IOException e) {
            throw new IllegalStateException("Gagal menyimpan file gambar", e);
        }
    }

    private String extractExtension(String filename) {
        if (filename == null) return "";
        int dot = filename.lastIndexOf('.');
        if (dot < 0 || dot == filename.length() - 1) return "";
        return filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }
}
