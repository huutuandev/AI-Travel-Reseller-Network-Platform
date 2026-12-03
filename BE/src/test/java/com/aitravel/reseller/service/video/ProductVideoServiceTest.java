package com.aitravel.reseller.service.video;

import com.aitravel.reseller.exception.ResourceNotFoundException;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.merchant.MerchantProductService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ProductVideoServiceTest {
    private final JdbcClient db = mock(JdbcClient.class, RETURNS_DEEP_STUBS);
    private final TransactionTemplate transaction = mock(TransactionTemplate.class);
    private final MerchantProductService products = mock(MerchantProductService.class);
    private final CloudinaryVideoStorage storage = mock(CloudinaryVideoStorage.class);
    private final Mp4VideoInspector inspector = spy(new Mp4VideoInspector());
    private final UUID product = UUID.randomUUID();
    private final UUID merchant = UUID.randomUUID();
    private final CustomUserDetails user = new CustomUserDetails(UUID.randomUUID(), "owner@example.test", List.of());
    private final MockMultipartFile file = new MockMultipartFile("file", "tour.mp4", "video/mp4", new byte[]{1});
    private final ProductVideoService service = new ProductVideoService(db, transaction, products, storage, inspector, 64);

    @BeforeEach
    void defaults() {
        when(products.requireOwnedProduct(product, user)).thenReturn(merchant);
        when(storage.configured()).thenReturn(true);
        when(db.sql(contains("FROM product_videos WHERE product_id")).param(product)
                .query(any(RowMapper.class)).list()).thenReturn(List.of());
    }

    @Test
    void rejectsEmptyFile() {
        assertThrows(IllegalArgumentException.class, () -> service.upload(product, null, user,
                new MockMultipartFile("file", "empty.mp4", "video/mp4", new byte[0])));
        verify(storage, never()).upload(anyString(), any());
    }

    @Test
    void rejectsWrongMimeAndWrongExtension() {
        assertThrows(IllegalArgumentException.class, () -> service.upload(product, null, user,
                new MockMultipartFile("file", "tour.mp4", "text/plain", new byte[]{1})));
        assertThrows(IllegalArgumentException.class, () -> service.upload(product, null, user,
                new MockMultipartFile("file", "tour.mov", "video/mp4", new byte[]{1})));
        verify(storage, never()).upload(anyString(), any());
    }

    @Test
    void rejectsDisguisedMp4BeforeCloudinary() {
        assertThrows(IllegalArgumentException.class, () -> service.upload(product, null, user, file));
        verify(storage, never()).upload(anyString(), any());
    }

    @Test
    void rejectsOversizedFile() {
        assertThrows(IllegalArgumentException.class, () -> service.upload(product, null, user,
                new MockMultipartFile("file", "large.mp4", "video/mp4", new byte[65])));
        verify(storage, never()).upload(anyString(), any());
    }

    @Test
    void rejectsMissingProductBeforeStorage() {
        UUID missing = UUID.randomUUID();
        doThrow(new ResourceNotFoundException("Product not found")).when(products).requireOwnedProduct(missing, user);
        assertThrows(ResourceNotFoundException.class, () -> service.upload(missing, null, user, file));
        verifyNoInteractions(storage);
    }

    @Test
    void rejectsAnUnapprovedReseller() {
        UUID campaign = UUID.randomUUID();
        when(db.sql(contains("JOIN campaign_applications")).params(campaign, user.getId())
                .query(UUID.class).optional()).thenReturn(Optional.empty());
        assertThrows(AccessDeniedException.class, () -> service.resellerVideos(campaign, user));
        assertThrows(AccessDeniedException.class, () -> service.resellerDelivery(campaign, UUID.randomUUID(), user, true));
    }

    @Test
    void returnsEmptyListForProductWithoutVideo() {
        assertTrue(service.merchantVideos(product, user).videos().isEmpty());
        assertEquals(64, service.merchantVideos(product, user).maxBytes());
    }

    @Test
    void leavesNoActiveVideoWhenCloudinaryFails() throws Exception {
        doReturn(2.0).when(inspector).duration(any(Path.class));
        when(storage.upload(anyString(), any())).thenThrow(new VideoStorageException("Cloudinary failed"));
        assertThrows(VideoStorageException.class, () -> service.upload(product, null, user, file));
        verifyNoInteractions(transaction);
    }

    @Test
    void schedulesCleanupWhenDatabaseCommitFailsAfterUpload() throws Exception {
        doReturn(2.0).when(inspector).duration(any(Path.class));
        when(storage.upload(anyString(), any())).thenReturn(new CloudinaryVideoStorage.Uploaded("https://example.test/video", null));
        doThrow(new IllegalStateException("Commit failed")).when(transaction).executeWithoutResult(any());
        JdbcClient.StatementSpec cleanup = mock(JdbcClient.StatementSpec.class);
        when(db.sql(contains("WHERE id = ? AND cleanup_after IS NOT NULL"))).thenReturn(cleanup);
        when(cleanup.param(any(UUID.class))).thenReturn(cleanup);
        assertThrows(IllegalStateException.class, () -> service.upload(product, null, user, file));
        verify(cleanup).update();
    }
}
