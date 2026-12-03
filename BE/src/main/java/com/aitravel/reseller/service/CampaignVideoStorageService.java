package com.aitravel.reseller.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.UUID;

@Service
public class CampaignVideoStorageService {
    public static final long MAX_BYTES = 200L * 1024 * 1024;
    private final Path root;

    public CampaignVideoStorageService(@Value("${app.media.storage-path:./uploads/videos}") String storagePath) {
        this.root = Path.of(storagePath).toAbsolutePath().normalize();
    }

    public StoredVideo store(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("Video file is required");
        if (file.getSize() > MAX_BYTES) throw new IllegalArgumentException("Video must not exceed 200 MB");
        String type = detectType(file);
        String extension = "video/mp4".equals(type) ? ".mp4" : ".webm";
        String key = UUID.randomUUID() + extension;
        try {
            Files.createDirectories(root);
            Path target = safePath(key);
            try (InputStream input = file.getInputStream()) {
                Files.copy(input, target, StandardCopyOption.REPLACE_EXISTING);
            }
            return new StoredVideo(key, type, Files.size(target));
        } catch (IOException e) {
            try { Files.deleteIfExists(safePath(key)); } catch (IOException ignored) { }
            throw new IllegalStateException("Could not store campaign video", e);
        }
    }

    public Path path(String key) {
        Path path = safePath(key);
        if (!Files.isRegularFile(path)) throw new IllegalStateException("Campaign video file is missing");
        return path;
    }

    public void delete(String key) {
        if (key == null || key.isBlank()) return;
        try { Files.deleteIfExists(safePath(key)); }
        catch (IOException e) { throw new IllegalStateException("Could not delete campaign video", e); }
    }

    private Path safePath(String key) {
        Path path = root.resolve(key).normalize();
        if (!path.getParent().equals(root) || !key.matches("[0-9a-fA-F-]{36}\\.(mp4|webm)")) {
            throw new IllegalArgumentException("Invalid campaign video key");
        }
        return path;
    }

    private String detectType(MultipartFile file) {
        String name = file.getOriginalFilename() == null ? "" : Path.of(file.getOriginalFilename()).getFileName().toString().toLowerCase(Locale.ROOT);
        try (InputStream input = file.getInputStream()) {
            byte[] header = input.readNBytes(12);
            boolean mp4 = header.length >= 8 && header[4] == 'f' && header[5] == 't' && header[6] == 'y' && header[7] == 'p';
            boolean webm = header.length >= 4 && (header[0] & 0xff) == 0x1a && (header[1] & 0xff) == 0x45 && (header[2] & 0xff) == 0xdf && (header[3] & 0xff) == 0xa3;
            if (mp4 && name.endsWith(".mp4")) return "video/mp4";
            if (webm && name.endsWith(".webm")) return "video/webm";
        } catch (IOException e) {
            throw new IllegalArgumentException("Could not read video file", e);
        }
        throw new IllegalArgumentException("Upload a valid MP4 or WebM video");
    }

    public record StoredVideo(String storageKey, String mediaType, long fileSizeBytes) {}
}
