package com.aitravel.reseller.service.publicapi;

import com.aitravel.reseller.dto.respone.merchant.MerchantBookingDtos;
import com.aitravel.reseller.entity.Booking;
import com.aitravel.reseller.entity.Campaign;
import com.aitravel.reseller.entity.CampaignApplication;
import com.aitravel.reseller.entity.Merchant;
import com.aitravel.reseller.entity.Product;
import com.aitravel.reseller.entity.TrackingLink;
import com.aitravel.reseller.exception.ResourceNotFoundException;
import com.aitravel.reseller.repository.BookingRepository;
import com.aitravel.reseller.repository.TrackingLinkRepository;
import com.aitravel.reseller.repository.merchant.MerchantBookingQueryRepository;
import com.aitravel.reseller.repository.merchant.MerchantCommissionPayoutRepository;
import com.aitravel.reseller.service.RedisService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class TrackingVisitService {
    private static final String PROCESSING = "__PROCESSING__";
    private static final Duration PROCESSING_TTL = Duration.ofSeconds(90);
    private static final Duration RESULT_TTL = Duration.ofMinutes(30);

    private final TrackingLinkRepository trackingLinkRepository;
    private final BookingRepository bookingRepository;
    private final MerchantBookingQueryRepository bookingQueryRepository;
    private final MerchantCommissionPayoutRepository financeRepository;
    private final RedisService redisService;

    @Transactional
    public MerchantBookingDtos.BookingItem visit(
            String rawTrackingCode,
            UUID visitId
    ) {
        String trackingCode = normalizeTrackingCode(rawTrackingCode);
        if (visitId == null) {
            throw new IllegalArgumentException("Idempotency-Key is required");
        }

        TrackingLink trackingLink = trackingLinkRepository
                .findByTrackingCode(trackingCode)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Tracking link not found"
                ));

        if (!"ACTIVE".equals(trackingLink.getStatus())) {
            throw new IllegalStateException("Tracking link is not active");
        }

        CampaignApplication application = trackingLink.getCampaignApplication();
        if (!"APPROVED".equals(application.getStatus())) {
            throw new IllegalStateException(
                    "The reseller's campaign application is not approved"
            );
        }

        Campaign campaign = application.getCampaign();
        if (!"ACTIVE".equals(campaign.getStatus())) {
            throw new IllegalStateException("Campaign is not active");
        }

        Instant now = Instant.now();
        if (campaign.getStartDate() != null && now.isBefore(campaign.getStartDate())) {
            throw new IllegalStateException("Campaign has not started");
        }
        if (campaign.getEndDate() != null && now.isAfter(campaign.getEndDate())) {
            throw new IllegalStateException("Campaign has ended");
        }

        Product product = campaign.getProduct();
        Merchant merchant = product.getMerchant();
        if (!"ACTIVE".equals(merchant.getStatus())) {
            throw new IllegalStateException("Merchant is not active");
        }
        if (!"AVAILABLE".equals(product.getAvailabilityStatus())) {
            throw new IllegalStateException("Product is not available");
        }

        String idempotencyKey = "tracking:visit:"
                + trackingCode
                + ":"
                + visitId;

        String cachedBookingId = redisService.get(idempotencyKey);
        if (cachedBookingId != null) {
            return existingBooking(cachedBookingId, idempotencyKey, merchant.getId());
        }

        if (!redisService.saveIfAbsent(
                idempotencyKey,
                PROCESSING,
                PROCESSING_TTL
        )) {
            cachedBookingId = redisService.get(idempotencyKey);
            if (cachedBookingId != null && !PROCESSING.equals(cachedBookingId)) {
                return existingBooking(
                        cachedBookingId,
                        idempotencyKey,
                        merchant.getId()
                );
            }
            throw new IllegalStateException(
                    "This visit is already being processed; retry shortly"
            );
        }

        try {
            int clickUpdated = trackingLinkRepository
                    .incrementClickCountIfActive(trackingLink.getId());
            if (clickUpdated != 1) {
                throw new IllegalStateException(
                        "Tracking link became inactive; reload and try again"
                );
            }

            BigDecimal totalAmount = product.getSalePrice() != null
                    ? product.getSalePrice()
                    : product.getPrice();

            Booking booking = Booking.builder()
                    .merchant(merchant)
                    .product(product)
                    .trackingLink(trackingLink)
                    .totalAmount(totalAmount)
                    .currency(product.getCurrency())
                    .bookingStatus("CONFIRMED")
                    .build();

            booking = bookingRepository.saveAndFlush(booking);

            redisService.save(
                    idempotencyKey,
                    booking.getId().toString(),
                    RESULT_TTL.toSeconds(),
                    java.util.concurrent.TimeUnit.SECONDS
            );

            return bookingQueryRepository.findDetailForMerchant(
                            merchant.getId(),
                            booking.getId()
                    )
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Created booking could not be loaded"
                    ));
        } catch (RuntimeException exception) {
            redisService.delete(idempotencyKey);
            throw exception;
        }
    }

    @Transactional
    public MerchantBookingDtos.BookingItem simulatePayment(
            String rawTrackingCode,
            UUID visitId
    ) {
        String trackingCode = normalizeTrackingCode(rawTrackingCode);
        if (visitId == null) {
            throw new IllegalArgumentException("Idempotency-Key is required");
        }

        TrackingLink trackingLink = trackingLinkRepository
                .findByTrackingCode(trackingCode)
                .orElseThrow(() -> new ResourceNotFoundException("Tracking link not found"));
        String idempotencyKey = "tracking:visit:" + trackingCode + ":" + visitId;
        String cachedBookingId = redisService.get(idempotencyKey);
        if (cachedBookingId == null || PROCESSING.equals(cachedBookingId)) {
            throw new ResourceNotFoundException("No active demo checkout was found for this visit");
        }

        final UUID bookingId;
        try {
            bookingId = UUID.fromString(cachedBookingId);
        } catch (IllegalArgumentException exception) {
            redisService.delete(idempotencyKey);
            throw new IllegalStateException("Stored visit result is invalid; restart the demo checkout");
        }

        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Booking for this visit was not found"));
        UUID merchantId = trackingLink.getCampaignApplication()
                .getCampaign().getProduct().getMerchant().getId();
        if (!merchantId.equals(booking.getMerchant().getId())
                || booking.getTrackingLink() == null
                || !trackingLink.getId().equals(booking.getTrackingLink().getId())) {
            throw new IllegalStateException("Booking does not belong to this tracking visit");
        }

        if ("CONFIRMED".equals(booking.getBookingStatus())) {
            int updated = bookingQueryRepository.transitionToCompleted(merchantId, bookingId);
            if (updated != 1) {
                Booking latest = bookingRepository.findById(bookingId)
                        .orElseThrow(() -> new ResourceNotFoundException("Booking was not found"));
                if (!"COMPLETED".equals(latest.getBookingStatus())) {
                    throw new IllegalStateException("Booking status changed; refresh and try again");
                }
            }
        } else if (!"COMPLETED".equals(booking.getBookingStatus())) {
            throw new IllegalStateException("Only a confirmed booking can complete demo payment");
        }

        // Reuses the existing idempotent DB commission calculation based on the campaign snapshot.
        financeRepository.createCommissionForCompletedBooking(merchantId, bookingId);
        return bookingQueryRepository.findDetailForMerchant(merchantId, bookingId)
                .orElseThrow(() -> new ResourceNotFoundException("Completed booking could not be loaded"));
    }
    private MerchantBookingDtos.BookingItem existingBooking(
            String cachedBookingId,
            String idempotencyKey,
            UUID merchantId
    ) {
        if (PROCESSING.equals(cachedBookingId)) {
            throw new IllegalStateException(
                    "This visit is already being processed; retry shortly"
            );
        }

        final UUID bookingId;
        try {
            bookingId = UUID.fromString(cachedBookingId);
        } catch (IllegalArgumentException exception) {
            redisService.delete(idempotencyKey);
            throw new IllegalStateException(
                    "Stored visit result is invalid; retry the request"
            );
        }

        return bookingQueryRepository.findDetailForMerchant(merchantId, bookingId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Booking for this visit was not found"
                ));
    }

    private String normalizeTrackingCode(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Tracking code is required");
        }

        String normalized = value.trim();
        if (normalized.length() > 100) {
            throw new IllegalArgumentException("Tracking code is too long");
        }
        return normalized;
    }
}
