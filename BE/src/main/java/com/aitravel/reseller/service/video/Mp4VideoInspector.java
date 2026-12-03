package com.aitravel.reseller.service.video;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.TimeUnit;

@Component
public class Mp4VideoInspector {
    private final ObjectMapper json = new ObjectMapper();

    public double duration(Path path) throws IOException {
        try (var input = Files.newInputStream(path)) {
            byte[] header = input.readNBytes(12);
            if (header.length != 12 || !"ftyp".equals(new String(header, 4, 4, StandardCharsets.US_ASCII))
                    || "qt  ".equals(new String(header, 8, 4, StandardCharsets.US_ASCII))) {
                throw invalidVideo();
            }
        }
        Process probe;
        try {
            probe = new ProcessBuilder("ffprobe", "-v", "error", "-protocol_whitelist", "file",
                    "-f", "mov", "-select_streams", "V:0", "-count_packets",
                    "-show_entries", "stream=codec_name,nb_read_packets:format=duration",
                    "-of", "json", path.toAbsolutePath().toString())
                    .redirectError(ProcessBuilder.Redirect.DISCARD).start();
        } catch (IOException e) {
            throw new VideoStorageException("Video inspection is unavailable");
        }
        try {
            if (!probe.waitFor(20, TimeUnit.SECONDS) || probe.exitValue() != 0) throw invalidVideo();
            JsonNode data = json.readTree(probe.getInputStream());
            JsonNode stream = data.path("streams").path(0);
            double duration = data.path("format").path("duration").asDouble();
            if (!"h264".equals(stream.path("codec_name").asText())
                    || stream.path("nb_read_packets").asLong() < 1
                    || !Double.isFinite(duration) || duration <= 0) throw invalidVideo();
            return duration;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new VideoStorageException("Video inspection interrupted");
        } finally {
            if (probe.isAlive()) probe.destroyForcibly();
        }
    }

    private IllegalArgumentException invalidVideo() {
        return new IllegalArgumentException("The file must contain a playable H.264 MP4 video");
    }
}
