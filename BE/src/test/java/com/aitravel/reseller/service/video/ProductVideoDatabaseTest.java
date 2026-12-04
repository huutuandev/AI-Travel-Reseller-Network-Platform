package com.aitravel.reseller.service.video;

import com.aitravel.reseller.exception.ResourceNotFoundException;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.merchant.MerchantProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@SpringBootTest
@Transactional
class ProductVideoDatabaseTest {
    @Autowired private JdbcClient db;
    @Autowired private ProductVideoService videos;
    @Autowired private MerchantProductService products;
    @MockitoBean private CloudinaryVideoStorage storage;
    @MockitoBean private Mp4VideoInspector inspector;

    private final String image = "https://example.test/tour.jpg";
    private final MockMultipartFile file = new MockMultipartFile("file", "tour.mp4", "video/mp4", new byte[]{1, 2});
    private CustomUserDetails owner;
    private CustomUserDetails otherMerchant;
    private CustomUserDetails reseller;
    private UUID product;
    private UUID campaign;

    @BeforeEach
    void fixture() throws Exception {
        owner = user();
        otherMerchant = user();
        reseller = user();
        UUID merchant = merchant(owner);
        merchant(otherMerchant);
        product = db.sql("""
                INSERT INTO products (merchant_id, title, slug, images, price, availability_status, official_checkout_url)
                VALUES (?, 'Video tour', 'video-tour', CAST(? AS JSONB), 100, 'AVAILABLE', 'https://example.test')
                RETURNING id
                """).params(merchant, "[\"" + image + "\"]").query(UUID.class).single();
        campaign = db.sql("""
                INSERT INTO campaigns (product_id, title, commission_type, commission_rate, status)
                VALUES (?, 'Video campaign', 'PERCENTAGE', 10, 'ACTIVE') RETURNING id
                """).param(product).query(UUID.class).single();
        UUID resellerProfile = db.sql("""
                INSERT INTO reseller_profiles (user_id, status)
                VALUES (?, 'ACTIVE') RETURNING id
                """).param(reseller.getId()).query(UUID.class).single();
        db.sql("""
                INSERT INTO campaign_applications (campaign_id, reseller_id, status, commission_type_snapshot, commission_rate_snapshot)
                VALUES (?, ?, 'APPROVED', 'PERCENTAGE', 10)
                """).params(campaign, resellerProfile).update();
        when(storage.configured()).thenReturn(true);
        when(inspector.duration(any(Path.class))).thenReturn(1.5);
        when(storage.upload(anyString(), any(Path.class))).thenAnswer(call -> {
            Path fileOnDisk = call.getArgument(1);
            assertArrayEquals(file.getBytes(), Files.readAllBytes(fileOnDisk));
            return new CloudinaryVideoStorage.Uploaded("https://example.test/video.mp4", null);
        });
    }

    @Test
    void uploadsAndListsVideoWithoutChangingProductImages() throws Exception {
        var saved = videos.upload(product, null, owner, file);
        assertEquals("tour.mp4", saved.fileName());
        assertEquals(List.of(saved), videos.merchantVideos(product, owner).videos());
        assertEquals(List.of(image), products.get(product, owner).images());
    }

    @Test
    void rejectsUploadAndDeleteForAnotherMerchant() throws Exception {
        UUID id = videos.upload(product, null, owner, file).id();
        assertThrows(ResourceNotFoundException.class, () -> videos.upload(product, id, otherMerchant, file));
        assertThrows(ResourceNotFoundException.class, () -> videos.delete(product, id, otherMerchant));
        assertEquals(id, videos.merchantVideos(product, owner).videos().getFirst().id());
        verify(storage, times(1)).upload(anyString(), any(Path.class));
    }

    @Test
    void replacesOnlyTheExpectedActiveVideo() throws Exception {
        var original = videos.upload(product, null, owner, file);
        var replacement = videos.upload(product, original.id(), owner, file);
        assertNotEquals(original.id(), replacement.id());
        assertEquals(List.of(replacement), videos.merchantVideos(product, owner).videos());
        assertThrows(IllegalStateException.class, () -> videos.upload(product, original.id(), owner, file));
        videos.cleanup();
        verify(storage).destroy(endsWith(original.id().toString()));
        verify(storage, never()).destroy(endsWith(replacement.id().toString()));
    }

    @Test
    void failedReplacementKeepsPriorVideo() throws Exception {
        var original = videos.upload(product, null, owner, file);
        doThrow(new VideoStorageException("Unavailable")).when(storage).upload(anyString(), any(Path.class));
        assertThrows(VideoStorageException.class, () -> videos.upload(product, original.id(), owner, file));
        assertEquals(List.of(original), videos.merchantVideos(product, owner).videos());
    }

    @Test
    void deletesVideoAndCleansUpCloudinary() throws Exception {
        UUID id = videos.upload(product, null, owner, file).id();
        videos.delete(product, id, owner);
        assertTrue(videos.merchantVideos(product, owner).videos().isEmpty());
        assertThrows(ResourceNotFoundException.class, () -> videos.merchantDelivery(product, id, owner));
        videos.cleanup();
        verify(storage).destroy(endsWith(id.toString()));
    }

    @Test
    void approvedResellerCanListPlayAndDownload() throws Exception {
        var video = videos.upload(product, null, owner, file);
        when(storage.deliveryUrl(anyString(), eq(false))).thenReturn("https://example.test/play");
        when(storage.deliveryUrl(anyString(), eq(true))).thenReturn("https://example.test/download");
        assertEquals(List.of(video), videos.resellerVideos(campaign, reseller).videos());
        assertEquals("https://example.test/play", videos.resellerDelivery(campaign, video.id(), reseller, false).url());
        assertEquals("https://example.test/download", videos.resellerDelivery(campaign, video.id(), reseller, true).url());
    }

    @Test
    void suspendedApplicationRevokesAccess() throws Exception {
        UUID id = videos.upload(product, null, owner, file).id();
        db.sql("UPDATE campaign_applications SET status = 'SUSPENDED' WHERE campaign_id = ?").param(campaign).update();
        assertThrows(AccessDeniedException.class, () -> videos.resellerVideos(campaign, reseller));
        assertThrows(AccessDeniedException.class, () -> videos.resellerDelivery(campaign, id, reseller, true));
        verify(storage, never()).deliveryUrl(anyString(), anyBoolean());
    }

    private CustomUserDetails user() {
        String email = UUID.randomUUID() + "@example.test";
        UUID id = db.sql("""
                INSERT INTO users (email, full_name, password_hash, status)
                VALUES (?, 'Video test user', 'test', 'ACTIVE') RETURNING id
                """).param(email).query(UUID.class).single();
        return new CustomUserDetails(id, email, List.of());
    }

    private UUID merchant(CustomUserDetails user) {
        return db.sql("""
                INSERT INTO merchants (user_id, code, name, contact_email, subdomain, status)
                VALUES (?, ?, 'Video merchant', ?, ?, 'ACTIVE') RETURNING id
                """).params(user.getId(), user.getId().toString(), user.getUsername(), user.getId().toString())
                .query(UUID.class).single();
    }
}
