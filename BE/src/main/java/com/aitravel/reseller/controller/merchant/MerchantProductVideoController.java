package com.aitravel.reseller.controller.merchant;

import com.aitravel.reseller.dto.respone.ApiResponse;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.video.ProductVideoService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/merchant")
@RequiredArgsConstructor
@PreAuthorize("hasRole('MERCHANT')")
public class MerchantProductVideoController {
    private final ProductVideoService service;

    @GetMapping("/video-library")
    public ApiResponse<ProductVideoService.MerchantLibrary> library(
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Merchant video library", service.merchantLibrary(user));
    }

    @GetMapping("/products/{productId}/videos")
    public ApiResponse<ProductVideoService.VideoList> list(@PathVariable UUID productId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Product videos", service.merchantVideos(productId, user));
    }

    @PostMapping(value = "/products/{productId}/videos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ProductVideoService.VideoDetails> upload(@PathVariable UUID productId,
            @RequestPart("file") MultipartFile file, @AuthenticationPrincipal CustomUserDetails user) throws IOException {
        return ApiResponse.success("Video uploaded", service.upload(productId, null, user, file));
    }

    @PutMapping(value = "/products/{productId}/videos/{videoId}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<ProductVideoService.VideoDetails> replace(@PathVariable UUID productId, @PathVariable UUID videoId,
            @RequestPart("file") MultipartFile file, @AuthenticationPrincipal CustomUserDetails user) throws IOException {
        return ApiResponse.success("Video replaced", service.upload(productId, videoId, user, file));
    }

    @GetMapping("/products/{productId}/videos/{videoId}/play")
    public ApiResponse<ProductVideoService.Delivery> play(@PathVariable UUID productId, @PathVariable UUID videoId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success("Video playback", service.merchantDelivery(productId, videoId, user));
    }

    @DeleteMapping("/products/{productId}/videos/{videoId}")
    public ApiResponse<Void> delete(@PathVariable UUID productId, @PathVariable UUID videoId,
            @AuthenticationPrincipal CustomUserDetails user) {
        service.delete(productId, videoId, user);
        return ApiResponse.success("Video deleted", null);
    }
}
