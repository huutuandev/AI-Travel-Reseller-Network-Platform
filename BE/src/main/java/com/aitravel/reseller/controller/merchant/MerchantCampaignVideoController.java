package com.aitravel.reseller.controller.merchant;

import com.aitravel.reseller.dto.respone.ApiResponse;
import com.aitravel.reseller.dto.respone.CampaignVideoResponse;
import com.aitravel.reseller.entity.AiContent;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.CampaignVideoService;
import com.aitravel.reseller.service.CampaignVideoStorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/merchant")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MERCHANT')")
public class MerchantCampaignVideoController {
    private final CampaignVideoService service;
    private final CampaignVideoStorageService storage;

    @GetMapping("/campaign-videos")
    public ApiResponse<List<CampaignVideoResponse>> library(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Campaign video library retrieved", service.merchantLibrary(user));
    }

    @GetMapping("/campaigns/{campaignId}/videos")
    public ApiResponse<List<CampaignVideoResponse>> list(@PathVariable UUID campaignId, @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Campaign videos retrieved", service.merchantList(campaignId, user));
    }

    @GetMapping("/campaign-videos/{videoId}/file")
    public ResponseEntity<Resource> file(@PathVariable UUID videoId, @AuthenticationPrincipal CustomUserDetails user) {
        AiContent video = service.merchantVideo(videoId, user);
        return fileResponse(video);
    }

    private ResponseEntity<Resource> fileResponse(AiContent video) {
        FileSystemResource file = new FileSystemResource(storage.path(video.getStorageKey()));
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(video.getMediaType()))
                .contentLength(video.getFileSizeBytes())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline().filename(video.getOriginalFileName(), StandardCharsets.UTF_8).build().toString())
                .header(HttpHeaders.CACHE_CONTROL, "private, no-store")
                .body(file);
    }
}
