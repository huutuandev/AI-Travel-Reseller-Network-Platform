package com.aitravel.reseller.service.video;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.stream.Collectors;

@Component
public class CloudinaryVideoStorage {
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final ObjectMapper json = new ObjectMapper();
    private final String cloud;
    private final String key;
    private final String secret;

    public CloudinaryVideoStorage(
            @Value("${app.video.cloud-name}") String cloud,
            @Value("${app.video.api-key}") String key,
            @Value("${app.video.api-secret}") String secret
    ) {
        this.cloud = cloud;
        this.key = key;
        this.secret = secret;
    }

    public boolean configured() {
        return cloud.matches("[a-zA-Z0-9_-]+") && !key.isBlank() && !secret.isBlank();
    }

    public record Uploaded(String secureUrl, String thumbnailUrl) {}

    public Uploaded upload(String publicId, Path file) {
        JsonNode result = post("upload", Map.of(
                "type", "authenticated",
                "public_id", publicId,
                "overwrite", "false",
                "eager", "so_0,w_640,c_limit/jpg"
        ), file);
        String url = result.path("secure_url").asText();
        String thumbnail = result.path("eager").path(0).path("secure_url").asText();
        if (!publicId.equals(result.path("public_id").asText())
                || !"mp4".equals(result.path("format").asText())
                || !"authenticated".equals(result.path("type").asText())
                || !url.startsWith("https://")) {
            throw new VideoStorageException("Cloudinary returned unexpected video metadata");
        }
        return new Uploaded(url, thumbnail.startsWith("https://") ? thumbnail : null);
    }

    public void destroy(String publicId) {
        String result = post("destroy", Map.of(
                "public_id", publicId, "type", "authenticated", "invalidate", "true"
        ), null).path("result").asText();
        if (!"ok".equals(result) && !"not found".equals(result)) {
            throw new VideoStorageException("Cloudinary did not confirm video deletion");
        }
    }

    public String deliveryUrl(String publicId, boolean download) {
        requireConfiguration();
        long now = Instant.now().getEpochSecond();
        Map<String, String> parameters = new TreeMap<>(Map.of(
                "public_id", publicId, "format", "mp4", "type", "authenticated",
                "timestamp", Long.toString(now), "expires_at", Long.toString(now + 900)
        ));
        if (download) parameters.put("attachment", "true");
        return endpoint("download") + "?" + signed(parameters).entrySet().stream()
                .map(pair -> pair.getKey() + "=" + URLEncoder.encode(pair.getValue(), StandardCharsets.UTF_8))
                .collect(Collectors.joining("&"));
    }

    private JsonNode post(String action, Map<String, String> fields, Path file) {
        requireConfiguration();
        String boundary = UUID.randomUUID().toString();
        StringBuilder prefix = new StringBuilder();
        Map<String, String> parameters = new TreeMap<>(fields);
        parameters.put("timestamp", Long.toString(Instant.now().getEpochSecond()));
        signed(parameters).forEach((name, value) -> prefix.append("--").append(boundary)
                .append("\r\nContent-Disposition: form-data; name=\"").append(name)
                .append("\"\r\n\r\n").append(value).append("\r\n"));
        try {
            HttpRequest.BodyPublisher end = HttpRequest.BodyPublishers.ofString("--" + boundary + "--\r\n");
            HttpRequest.BodyPublisher body;
            if (file == null) {
                body = HttpRequest.BodyPublishers.concat(HttpRequest.BodyPublishers.ofString(prefix.toString()), end);
            } else {
                prefix.append("--").append(boundary)
                        .append("\r\nContent-Disposition: form-data; name=\"file\"; filename=\"video.mp4\"")
                        .append("\r\nContent-Type: video/mp4\r\n\r\n");
                body = HttpRequest.BodyPublishers.concat(HttpRequest.BodyPublishers.ofString(prefix.toString()),
                        HttpRequest.BodyPublishers.ofFile(file), HttpRequest.BodyPublishers.ofString("\r\n"), end);
            }
            HttpRequest request = HttpRequest.newBuilder(URI.create(endpoint(action)))
                    .timeout(file == null ? Duration.ofSeconds(15) : Duration.ofMinutes(3))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(body).build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) {
                throw new VideoStorageException("Cloudinary rejected the video operation (HTTP " + response.statusCode() + ")");
            }
            JsonNode payload = json.readTree(response.body());
            if (payload == null || !payload.isObject()) {
                throw new VideoStorageException("Cloudinary returned an invalid response");
            }
            return payload;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new VideoStorageException("Cloudinary operation interrupted");
        } catch (IOException e) {
            throw new VideoStorageException("Cloudinary connection or response failed");
        }
    }

    private void requireConfiguration() {
        if (!configured()) throw new VideoStorageException("Cloudinary video storage is not configured");
    }

    private String endpoint(String action) {
        return "https://api.cloudinary.com/v1_1/" + cloud + "/video/" + action;
    }

    private Map<String, String> signed(Map<String, String> fields) {
        Map<String, String> parameters = new TreeMap<>(fields);
        String signable = parameters.entrySet().stream()
                .map(pair -> pair.getKey() + "=" + pair.getValue().replace("&", "%26"))
                .collect(Collectors.joining("&"));
        parameters.put("signature", signature(signable));
        parameters.put("api_key", key);
        return parameters;
    }

    private String signature(String parameters) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest((parameters + secret).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
