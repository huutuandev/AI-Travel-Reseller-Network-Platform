package com.aitravel.reseller.controller.reseller;

import com.aitravel.reseller.dto.respone.ApiResponse;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.video.ProductVideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reseller/campaigns/{campaignId}/videos")
@RequiredArgsConstructor
@PreAuthorize("hasRole('RESELLER')")
public class ResellerProductVideoController {
    private final ProductVideoService service;

    @GetMapping
    public ApiResponse<ProductVideoService.VideoList> list(@PathVariable UUID campaignId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Marketing videos", service.resellerVideos(campaignId, user));
    }

    @GetMapping("/{videoId}/{action:play|download}")
    public ApiResponse<ProductVideoService.Delivery> delivery(@PathVariable UUID campaignId, @PathVariable UUID videoId,
            @PathVariable String action, @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Marketing video link",
                service.resellerDelivery(campaignId, videoId, user, "download".equals(action)));
    }
}
