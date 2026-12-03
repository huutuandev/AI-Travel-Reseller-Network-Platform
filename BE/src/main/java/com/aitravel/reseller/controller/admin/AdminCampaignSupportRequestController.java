package com.aitravel.reseller.controller.admin;

import com.aitravel.reseller.dto.request.merchant.CampaignSupportRequestDtos;
import com.aitravel.reseller.dto.respone.ApiResponse;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.admin.AdminCampaignSupportRequestService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/support-requests")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminCampaignSupportRequestController {
    private final AdminCampaignSupportRequestService service;

    @GetMapping
    public ApiResponse<CampaignSupportRequestDtos.PageResponse> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String status) {
        return ApiResponse.success("Support requests retrieved", service.list(page, size, status));
    }

    @PatchMapping("/{requestId}/status")
    public ApiResponse<CampaignSupportRequestDtos.RequestResponse> updateStatus(
            @PathVariable UUID requestId,
            @Valid @RequestBody CampaignSupportRequestDtos.StatusRequest request,
            @AuthenticationPrincipal CustomUserDetails admin) {
        return ApiResponse.success("Support request updated", service.update(requestId, request, admin));
    }
}
