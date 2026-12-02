package com.aitravel.reseller.service.merchant;

import com.aitravel.reseller.dto.respone.merchant.MerchantResellerDtos;
import com.aitravel.reseller.entity.Merchant;
import com.aitravel.reseller.entity.Role;
import com.aitravel.reseller.entity.User;
import com.aitravel.reseller.repository.MerchantRepository;
import com.aitravel.reseller.repository.merchant.MerchantResellerRepository;
import com.aitravel.reseller.security.user.CustomUserDetails;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class MerchantResellerServiceTest {

    @Mock
    private MerchantResellerRepository resellerRepository;

    @Mock
    private MerchantRepository merchantRepository;

    @InjectMocks
    private MerchantResellerService service;

    private CustomUserDetails merchantUserDetails;
    private Merchant merchant;
    private UUID applicationId;
    private UUID resellerId;
    private UUID campaignId;
    private UUID productId;

    @BeforeEach
    void setUp() {
        Role role = Role.builder()
                .id(UUID.randomUUID())
                .name("ROLE_MERCHANT")
                .scope("GLOBAL")
                .build();

        User merchantUser = User.builder()
                .id(UUID.randomUUID())
                .email("merchant@test.com")
                .fullName("Da Nang Travel")
                .status("ACTIVE")
                .roles(Set.of(role))
                .build();

        merchantUserDetails = new CustomUserDetails(merchantUser);

        merchant = Merchant.builder()
                .id(UUID.randomUUID())
                .user(merchantUser)
                .code("DN-TRAVEL-001")
                .name("Da Nang Travel")
                .subdomain("danangtravel")
                .status("ACTIVE")
                .build();

        applicationId = UUID.randomUUID();
        resellerId = UUID.randomUUID();
        campaignId = UUID.randomUUID();
        productId = UUID.randomUUID();

        when(merchantRepository.findByUserId(merchantUser.getId()))
                .thenReturn(Optional.of(merchant));
    }

    @Test
    void approvePendingApplication_updatesStatusAndCreatesTrackingLink() {
        var locked = new MerchantResellerRepository.ApplicationLockRow(
                applicationId,
                resellerId,
                "PENDING",
                "ACTIVE",
                "https://example.com/checkout/ba-na-hills"
        );
        var expected = buildParticipation("APPROVED", buildTrackingLink("ACTIVE"));

        when(resellerRepository.findApplicationForUpdate(merchant.getId(), applicationId))
                .thenReturn(Optional.of(locked));
        when(resellerRepository.updateApplicationStatus(applicationId, "APPROVED"))
                .thenReturn(1);
        when(resellerRepository.hasTrackingLink(applicationId))
                .thenReturn(false);
        when(resellerRepository.insertTrackingLinkIfAbsent(
                eq(applicationId),
                eq(resellerId),
                anyString(),
                eq("https://example.com/checkout/ba-na-hills")
        )).thenReturn(1);
        when(resellerRepository.findApplicationById(merchant.getId(), applicationId))
                .thenReturn(Optional.of(expected));

        var result = service.changeApplicationStatus(
                applicationId,
                new MerchantResellerDtos.StatusRequest("APPROVED"),
                merchantUserDetails
        );

        assertEquals("APPROVED", result.applicationStatus());
        assertNotNull(result.trackingLink());
        assertEquals("ACTIVE", result.trackingLink().status());

        ArgumentCaptor<String> codeCaptor = ArgumentCaptor.forClass(String.class);
        verify(resellerRepository).insertTrackingLinkIfAbsent(
                eq(applicationId),
                eq(resellerId),
                codeCaptor.capture(),
                eq("https://example.com/checkout/ba-na-hills")
        );
        assertTrue(
                codeCaptor.getValue().matches("^TRK-[A-Z0-9]{10}$"),
                "Tracking code should match TRK-<10 uppercase alphanumerics>"
        );
    }

    @Test
    void approveAlreadyApprovedApplication_isIdempotentAndDoesNotCreateDuplicate() {
        var locked = new MerchantResellerRepository.ApplicationLockRow(
                applicationId,
                resellerId,
                "APPROVED",
                "ACTIVE",
                "https://example.com/checkout/ba-na-hills"
        );
        var expected = buildParticipation("APPROVED", buildTrackingLink("ACTIVE"));

        when(resellerRepository.findApplicationForUpdate(merchant.getId(), applicationId))
                .thenReturn(Optional.of(locked));
        when(resellerRepository.hasTrackingLink(applicationId))
                .thenReturn(true);
        when(resellerRepository.findApplicationById(merchant.getId(), applicationId))
                .thenReturn(Optional.of(expected));

        var result = service.changeApplicationStatus(
                applicationId,
                new MerchantResellerDtos.StatusRequest("APPROVED"),
                merchantUserDetails
        );

        assertEquals("APPROVED", result.applicationStatus());
        verify(resellerRepository, never()).updateApplicationStatus(any(), any());
        verify(resellerRepository, never()).insertTrackingLinkIfAbsent(any(), any(), any(), any());
        verify(resellerRepository).updateTrackingLinkStatus(applicationId, "ACTIVE");
    }

    @Test
    void approvePendingApplication_retriesTrackingCodeOnCollision() {
        var locked = new MerchantResellerRepository.ApplicationLockRow(
                applicationId,
                resellerId,
                "PENDING",
                "ACTIVE",
                "https://example.com/checkout/ba-na-hills"
        );
        var expected = buildParticipation("APPROVED", buildTrackingLink("ACTIVE"));

        when(resellerRepository.findApplicationForUpdate(merchant.getId(), applicationId))
                .thenReturn(Optional.of(locked));
        when(resellerRepository.updateApplicationStatus(applicationId, "APPROVED"))
                .thenReturn(1);
        when(resellerRepository.hasTrackingLink(applicationId))
                .thenReturn(false, false);
        when(resellerRepository.insertTrackingLinkIfAbsent(
                eq(applicationId),
                eq(resellerId),
                anyString(),
                eq("https://example.com/checkout/ba-na-hills")
        )).thenReturn(0, 1);
        when(resellerRepository.findApplicationById(merchant.getId(), applicationId))
                .thenReturn(Optional.of(expected));

        service.changeApplicationStatus(
                applicationId,
                new MerchantResellerDtos.StatusRequest("APPROVED"),
                merchantUserDetails
        );

        verify(resellerRepository, times(2)).insertTrackingLinkIfAbsent(
                eq(applicationId),
                eq(resellerId),
                anyString(),
                eq("https://example.com/checkout/ba-na-hills")
        );
    }

    @Test
    void approvePendingApplication_rejectsEndedCampaign() {
        var locked = new MerchantResellerRepository.ApplicationLockRow(
                applicationId,
                resellerId,
                "PENDING",
                "ENDED",
                "https://example.com/checkout/ba-na-hills"
        );

        when(resellerRepository.findApplicationForUpdate(merchant.getId(), applicationId))
                .thenReturn(Optional.of(locked));

        assertThrows(
                IllegalStateException.class,
                () -> service.changeApplicationStatus(
                        applicationId,
                        new MerchantResellerDtos.StatusRequest("APPROVED"),
                        merchantUserDetails
                )
        );

        verify(resellerRepository, never()).updateApplicationStatus(any(), any());
        verify(resellerRepository, never()).insertTrackingLinkIfAbsent(any(), any(), any(), any());
    }

    @Test
    void rejectPendingApplication_doesNotCreateTrackingLink() {
        var locked = new MerchantResellerRepository.ApplicationLockRow(
                applicationId,
                resellerId,
                "PENDING",
                "ACTIVE",
                "https://example.com/checkout/ba-na-hills"
        );
        var expected = buildParticipation("REJECTED", null);

        when(resellerRepository.findApplicationForUpdate(merchant.getId(), applicationId))
                .thenReturn(Optional.of(locked));
        when(resellerRepository.updateApplicationStatus(applicationId, "REJECTED"))
                .thenReturn(1);
        when(resellerRepository.findApplicationById(merchant.getId(), applicationId))
                .thenReturn(Optional.of(expected));

        var result = service.changeApplicationStatus(
                applicationId,
                new MerchantResellerDtos.StatusRequest("REJECTED"),
                merchantUserDetails
        );

        assertEquals("REJECTED", result.applicationStatus());
        assertNull(result.trackingLink());
        verify(resellerRepository, never()).insertTrackingLinkIfAbsent(any(), any(), any(), any());
        verify(resellerRepository, never()).updateTrackingLinkStatus(any(), any());
    }

    @Test
    void suspendApprovedApplication_deactivatesTrackingLink() {
        var locked = new MerchantResellerRepository.ApplicationLockRow(
                applicationId,
                resellerId,
                "APPROVED",
                "ACTIVE",
                "https://example.com/checkout/ba-na-hills"
        );
        var expected = buildParticipation("SUSPENDED", buildTrackingLink("INACTIVE"));

        when(resellerRepository.findApplicationForUpdate(merchant.getId(), applicationId))
                .thenReturn(Optional.of(locked));
        when(resellerRepository.updateApplicationStatus(applicationId, "SUSPENDED"))
                .thenReturn(1);
        when(resellerRepository.findApplicationById(merchant.getId(), applicationId))
                .thenReturn(Optional.of(expected));

        var result = service.changeApplicationStatus(
                applicationId,
                new MerchantResellerDtos.StatusRequest("SUSPENDED"),
                merchantUserDetails
        );

        assertEquals("SUSPENDED", result.applicationStatus());
        assertEquals("INACTIVE", result.trackingLink().status());
        verify(resellerRepository).updateTrackingLinkStatus(applicationId, "INACTIVE");
    }

    @Test
    void restoreSuspendedApplication_reactivatesExistingTrackingLink() {
        var locked = new MerchantResellerRepository.ApplicationLockRow(
                applicationId,
                resellerId,
                "SUSPENDED",
                "ACTIVE",
                "https://example.com/checkout/ba-na-hills"
        );
        var expected = buildParticipation("APPROVED", buildTrackingLink("ACTIVE"));

        when(resellerRepository.findApplicationForUpdate(merchant.getId(), applicationId))
                .thenReturn(Optional.of(locked));
        when(resellerRepository.updateApplicationStatus(applicationId, "APPROVED"))
                .thenReturn(1);
        when(resellerRepository.hasTrackingLink(applicationId))
                .thenReturn(true);
        when(resellerRepository.findApplicationById(merchant.getId(), applicationId))
                .thenReturn(Optional.of(expected));

        var result = service.changeApplicationStatus(
                applicationId,
                new MerchantResellerDtos.StatusRequest("APPROVED"),
                merchantUserDetails
        );

        assertEquals("APPROVED", result.applicationStatus());
        assertEquals("ACTIVE", result.trackingLink().status());
        verify(resellerRepository).updateTrackingLinkStatus(applicationId, "ACTIVE");
        verify(resellerRepository, never()).insertTrackingLinkIfAbsent(any(), any(), any(), any());
    }

    private MerchantResellerDtos.TrackingLinkSummary buildTrackingLink(String status) {
        return new MerchantResellerDtos.TrackingLinkSummary(
                UUID.randomUUID(),
                "TRK-8F4K2M9P1Q",
                "https://aitravel.vn/r/TRK-8F4K2M9P1Q",
                "https://example.com/checkout/ba-na-hills",
                status,
                0,
                Instant.now()
        );
    }

    private MerchantResellerDtos.CampaignParticipation buildParticipation(
            String status,
            MerchantResellerDtos.TrackingLinkSummary trackingLink
    ) {
        return new MerchantResellerDtos.CampaignParticipation(
                applicationId,
                resellerId,
                campaignId,
                "Ba Na Hills Summer",
                productId,
                "Ba Na Hills Tour",
                "ACTIVE",
                status,
                "PERCENTAGE",
                new BigDecimal("15.00"),
                Instant.now(),
                Instant.now(),
                trackingLink
        );
    }
}
