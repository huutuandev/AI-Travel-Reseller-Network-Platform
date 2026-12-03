package com.aitravel.reseller.service.video;

import com.aitravel.reseller.exception.ResourceNotFoundException;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.merchant.MerchantProductService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;

@Slf4j
@Service
@EnableScheduling
public class ProductVideoService {
    private final JdbcClient db;
    private final TransactionTemplate transaction;
    private final MerchantProductService products;
    private final CloudinaryVideoStorage storage;
    private final Mp4VideoInspector inspector;
    private final long maxBytes;

    public ProductVideoService(JdbcClient db, TransactionTemplate transaction, MerchantProductService products,
                               CloudinaryVideoStorage storage, Mp4VideoInspector inspector,
                               @Value("${app.video.max-bytes}") long maxBytes) {
        if (maxBytes < 1 || maxBytes > 100_000_000) {
            throw new IllegalArgumentException("VIDEO_MAX_BYTES must be between 1 and 100000000");
        }
        this.db = db;
        this.transaction = transaction;
        this.products = products;
        this.storage = storage;
        this.inspector = inspector;
        this.maxBytes = maxBytes;
    }

    private record Video(UUID id, String publicId, String fileName, String thumbnailUrl,
                         long sizeBytes, double durationSeconds) {}
    public record VideoDetails(UUID id, String fileName, String thumbnailUrl, long sizeBytes, double durationSeconds) {}
    public record VideoList(long maxBytes, List<VideoDetails> videos) {}
    public record Delivery(String url) {}
    public record LibraryProduct(UUID productId, String productTitle, VideoDetails video) {}
    public record MerchantLibrary(long maxBytes, List<LibraryProduct> products) {}

    public MerchantLibrary merchantLibrary(CustomUserDetails user) {
        UUID merchantId = products.requireActiveMerchantId(user);
        List<LibraryProduct> rows = db.sql("""
                SELECT p.id AS product_id, p.title, v.id AS video_id, v.file_name,
                       v.thumbnail_url, v.size_bytes, v.duration_seconds
                FROM products p
                LEFT JOIN product_videos v ON v.product_id = p.id AND v.cleanup_after IS NULL
                WHERE p.merchant_id = ?
                ORDER BY p.title, p.id
                """).param(merchantId).query((rs, index) -> {
            UUID videoId = rs.getObject("video_id", UUID.class);
            VideoDetails video = videoId == null ? null : new VideoDetails(videoId,
                    rs.getString("file_name"), rs.getString("thumbnail_url"),
                    rs.getLong("size_bytes"), rs.getDouble("duration_seconds"));
            return new LibraryProduct(rs.getObject("product_id", UUID.class), rs.getString("title"), video);
        }).list();
        return new MerchantLibrary(maxBytes, rows);
    }

    public VideoList merchantVideos(UUID productId, CustomUserDetails user) {
        products.requireOwnedProduct(productId, user);
        return videos(productId);
    }

    public VideoList resellerVideos(UUID campaignId, CustomUserDetails user) {
        return videos(resellerProduct(campaignId, user));
    }

    public Delivery merchantDelivery(UUID productId, UUID videoId, CustomUserDetails user) {
        products.requireOwnedProduct(productId, user);
        return deliver(productId, videoId, false);
    }

    public Delivery resellerDelivery(UUID campaignId, UUID videoId, CustomUserDetails user, boolean download) {
        return deliver(resellerProduct(campaignId, user), videoId, download);
    }

    public VideoDetails upload(UUID productId, UUID replaces, CustomUserDetails user, MultipartFile file) throws IOException {
        UUID merchantId = products.requireOwnedProduct(productId, user);
        requireCurrent(productId, replaces);
        String name = validateFile(file);

        UUID id = UUID.randomUUID();
        String publicId = "product-videos/" + merchantId + "/" + productId + "/" + id;
        Path localFile = Files.createTempFile("product-video-", ".mp4");
        try {
            file.transferTo(localFile);
            double duration = inspector.duration(localFile);
            if (!storage.configured()) throw new VideoStorageException("Cloudinary video storage is not configured");
            db.sql("""
                    INSERT INTO product_videos
                    (id, product_id, public_id, file_name, size_bytes, duration_seconds, cleanup_after)
                    VALUES (?, ?, ?, ?, ?, ?, NOW() + INTERVAL '20 minutes')
                    """).params(id, productId, publicId, name, file.getSize(), duration).update();
            var uploaded = storage.upload(publicId, localFile);
            try {
                transaction.executeWithoutResult(status -> {
                    lockProduct(productId);
                    products.requireOwnedProduct(productId, user);
                    requireCurrent(productId, replaces);
                    if (replaces != null) retire(replaces);
                    int updated = db.sql("""
                            UPDATE product_videos SET secure_url = ?, thumbnail_url = ?, cleanup_after = NULL
                            WHERE id = ? AND cleanup_after > NOW()
                            """).param(uploaded.secureUrl()).param(uploaded.thumbnailUrl()).param(id).update();
                    if (updated != 1) throw new IllegalStateException("Video upload expired");
                });
            } catch (RuntimeException failure) {
                try {
                    db.sql("UPDATE product_videos SET cleanup_after = NOW() WHERE id = ? AND cleanup_after IS NOT NULL")
                            .param(id).update();
                } catch (RuntimeException cleanupFailure) {
                    failure.addSuppressed(cleanupFailure);
                }
                throw failure;
            }
            return new VideoDetails(id, name, uploaded.thumbnailUrl(), file.getSize(), duration);
        } finally {
            try {
                Files.deleteIfExists(localFile);
            } catch (IOException e) {
                log.warn("Could not remove temporary file for video {}", id, e);
            }
        }
    }

    public void delete(UUID productId, UUID videoId, CustomUserDetails user) {
        products.requireOwnedProduct(productId, user);
        transaction.executeWithoutResult(status -> {
            lockProduct(productId);
            findVideo(productId, videoId);
            retire(videoId);
        });
    }

    @Scheduled(fixedDelay = 30_000)
    public void cleanup() {
        if (!storage.configured()) return;
        List<UUID> due = db.sql("""
                SELECT id FROM product_videos WHERE cleanup_after <= NOW()
                ORDER BY cleanup_after LIMIT 5
                """).query(UUID.class).list();
        for (UUID id : due) {
            try {
                transaction.executeWithoutResult(status -> db.sql("""
                        SELECT public_id FROM product_videos WHERE id = ? AND cleanup_after <= NOW()
                        FOR UPDATE SKIP LOCKED
                        """).param(id).query(String.class).optional().ifPresent(publicId -> {
                    storage.destroy(publicId);
                    db.sql("DELETE FROM product_videos WHERE id = ?").param(id).update();
                }));
            } catch (RuntimeException e) {
                log.warn("Cloudinary cleanup will be retried for video {}", id, e);
                db.sql("UPDATE product_videos SET cleanup_after = NOW() + INTERVAL '10 minutes' WHERE id = ? AND cleanup_after <= NOW()")
                        .param(id).update();
            }
        }
    }

    private UUID resellerProduct(UUID campaignId, CustomUserDetails user) {
        if (user == null) throw new AccessDeniedException("Reseller account is required");
        return db.sql("""
                SELECT c.product_id FROM campaigns c
                JOIN campaign_applications a ON a.campaign_id = c.id
                JOIN reseller_profiles r ON r.id = a.reseller_id
                WHERE c.id = ? AND r.user_id = ? AND r.status = 'ACTIVE' AND a.status = 'APPROVED'
                """).params(campaignId, user.getId()).query(UUID.class).optional()
                .orElseThrow(() -> new AccessDeniedException("Video resources require an approved campaign application"));
    }

    private VideoList videos(UUID productId) {
        return new VideoList(maxBytes, activeVideos(productId).stream()
                .map(video -> new VideoDetails(video.id(), video.fileName(), video.thumbnailUrl(),
                        video.sizeBytes(), video.durationSeconds())).toList());
    }

    private List<Video> activeVideos(UUID productId) {
        return db.sql("""
                SELECT id, public_id, file_name, thumbnail_url, size_bytes, duration_seconds
                FROM product_videos WHERE product_id = ? AND cleanup_after IS NULL
                """).param(productId).query((rs, row) -> new Video(rs.getObject("id", UUID.class),
                rs.getString("public_id"), rs.getString("file_name"), rs.getString("thumbnail_url"),
                rs.getLong("size_bytes"), rs.getDouble("duration_seconds"))).list();
    }

    private Video findVideo(UUID productId, UUID id) {
        return activeVideos(productId).stream().filter(video -> video.id().equals(id)).findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Video not found"));
    }

    private Delivery deliver(UUID productId, UUID id, boolean download) {
        return new Delivery(storage.deliveryUrl(findVideo(productId, id).publicId(), download));
    }

    private void requireCurrent(UUID productId, UUID expected) {
        UUID actual = activeVideos(productId).stream().map(Video::id).findFirst().orElse(null);
        if (!Objects.equals(expected, actual)) throw new IllegalStateException("The product video changed. Reload and try again.");
    }

    private void lockProduct(UUID productId) {
        db.sql("SELECT id FROM products WHERE id = ? FOR UPDATE").param(productId).query(UUID.class).single();
    }

    private void retire(UUID id) {
        db.sql("UPDATE product_videos SET cleanup_after = NOW() WHERE id = ?").param(id).update();
    }

    private String validateFile(MultipartFile file) {
        if (file.isEmpty()) throw new IllegalArgumentException("Select a non-empty MP4 video");
        if (file.getSize() > maxBytes) throw new IllegalArgumentException("Video exceeds the size limit");
        String original = Objects.toString(file.getOriginalFilename(), "").replace('\\', '/');
        String name = original.substring(original.lastIndexOf('/') + 1);
        String type = file.getContentType();
        if (name.length() > 255 || !name.toLowerCase(Locale.ROOT).endsWith(".mp4")
                || !("video/mp4".equalsIgnoreCase(type) || "application/octet-stream".equalsIgnoreCase(type))) {
            throw new IllegalArgumentException("Only MP4 video is supported");
        }
        return name;
    }
}
