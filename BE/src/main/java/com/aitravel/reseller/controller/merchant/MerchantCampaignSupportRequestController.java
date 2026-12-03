package com.aitravel.reseller.controller.merchant;

import com.aitravel.reseller.dto.request.merchant.CampaignSupportRequestDtos;
import com.aitravel.reseller.dto.respone.ApiResponse;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.merchant.MerchantCampaignSupportRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/merchant/support-requests")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MERCHANT')")
public class MerchantCampaignSupportRequestController {
    private final MerchantCampaignSupportRequestService service;

    @GetMapping
    public ApiResponse<CampaignSupportRequestDtos.PageResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Support requests retrieved", service.list(page, size, status, user));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CampaignSupportRequestDtos.RequestResponse>> create(
            @Valid @RequestBody CampaignSupportRequestDtos.CreateRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success("Support request created", service.create(request, user)));
    }

    @PatchMapping("/{requestId}/cancel")
    public ApiResponse<CampaignSupportRequestDtos.RequestResponse> cancel(
            @PathVariable UUID requestId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Support request cancelled", service.cancel(requestId, user));
    }
}
