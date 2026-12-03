package com.aitravel.reseller.controller.reseller;

import com.aitravel.reseller.dto.request.reseller.RegisterSocialVideoRequest;
import com.aitravel.reseller.dto.request.reseller.RefreshTikTokVideoMetricsRequest;
import com.aitravel.reseller.dto.respone.ApiResponse;
import com.aitravel.reseller.dto.respone.reseller.SocialVideoResponse;
import com.aitravel.reseller.dto.respone.reseller.SocialVideoMetricsResponse;
import com.aitravel.reseller.dto.respone.reseller.SavedTikTokVideoResponse;
import com.aitravel.reseller.dto.respone.reseller.TikTokVideoListResponse;
import com.aitravel.reseller.service.reseller.ResellerSocialVideoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/reseller/social-videos")
@RequiredArgsConstructor
@PreAuthorize("hasRole('RESELLER')")
@Tag(name = "Reseller social videos")
@SecurityRequirement(name = "BearerAuth")
public class ResellerSocialVideoController {
    private final ResellerSocialVideoService service;

    @GetMapping
    @Operation(summary = "List saved TikTok videos linked to the selected campaign")
    public ApiResponse<List<SavedTikTokVideoResponse>> listSavedTikTokVideos(
            @RequestParam UUID campaignApplicationId) {
        return ApiResponse.success("Saved TikTok videos retrieved",
                service.listSavedTikTokVideos(campaignApplicationId));
    }

    @GetMapping("/eligible")
    @Operation(summary = "List TikTok videos containing the selected campaign tracking link")
    public ApiResponse<TikTokVideoListResponse> listEligibleTikTokVideos(
            @RequestParam UUID campaignApplicationId,
            @RequestParam(defaultValue = "20") int maxCount,
            @RequestParam(required = false) Long cursor,
            @RequestParam(required = false) UUID socialAccountId) {
        return ApiResponse.success("Campaign TikTok videos retrieved",
                service.listEligibleTikTokVideos(campaignApplicationId, maxCount, cursor, socialAccountId));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Register a TikTok or Facebook video for an approved campaign")
    public ApiResponse<SocialVideoResponse> register(@Valid @RequestBody RegisterSocialVideoRequest request) {
        return ApiResponse.success("Social video registered; metrics are pending provider integration",
                service.register(request));
    }

    @PostMapping("/metrics")
    @Operation(summary = "Fetch TikTok metrics and create or refresh a campaign video")
    public ApiResponse<SocialVideoMetricsResponse> refreshTikTokMetrics(
            @Valid @RequestBody RefreshTikTokVideoMetricsRequest request) {
        return ApiResponse.success("TikTok video metrics saved", service.refreshTikTokMetrics(request));
    }
}
