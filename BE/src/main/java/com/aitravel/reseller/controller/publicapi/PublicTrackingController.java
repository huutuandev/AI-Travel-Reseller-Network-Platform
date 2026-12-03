package com.aitravel.reseller.controller.publicapi;

import com.aitravel.reseller.dto.respone.ApiResponse;
import com.aitravel.reseller.dto.respone.merchant.MerchantBookingDtos;
import com.aitravel.reseller.service.publicapi.TrackingVisitService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/public/tracking-links")
@RequiredArgsConstructor
@Tag(name = "Public tracking")
public class PublicTrackingController {
    private final TrackingVisitService service;

    @PostMapping("/{trackingCode}/visit")
    @Operation(
            summary = "Simulate a customer visit through a reseller tracking link",
            description = "Creates a demo CONFIRMED booking. A PENDING commission "
                    + "is created only after the booking is marked COMPLETED. "
                    + "No payment or checkout is performed. Reuse the same "
                    + "Idempotency-Key when retrying the same visit."
    )
    public ApiResponse<MerchantBookingDtos.BookingItem> visit(
            @PathVariable String trackingCode,
            @Parameter(description = "Unique UUID for this browser visit; reuse it on retry")
            @RequestHeader("Idempotency-Key") UUID visitId
    ) {
        return ApiResponse.success(
                "Demo visit recorded; confirmed booking created",
                service.visit(trackingCode, visitId)
        );
    }
}
