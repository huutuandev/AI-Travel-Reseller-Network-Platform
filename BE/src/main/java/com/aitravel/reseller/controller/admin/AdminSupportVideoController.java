package com.aitravel.reseller.controller.admin;

import com.aitravel.reseller.dto.respone.ApiResponse;
import com.aitravel.reseller.dto.respone.CampaignVideoResponse;
import com.aitravel.reseller.entity.AiContent;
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
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/support-requests")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminSupportVideoController {
    private final CampaignVideoService service;
    private final CampaignVideoStorageService storage;

    @GetMapping("/{requestId}/videos")
    public ApiResponse<List<CampaignVideoResponse>> list(@PathVariable UUID requestId) {
        return ApiResponse.success("Campaign videos retrieved", service.adminList(requestId));
    }

    @PostMapping(value = "/{requestId}/video", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<CampaignVideoResponse>> upload(
            @PathVariable UUID requestId,
            @RequestParam("title") String title,
            @RequestPart("file") MultipartFile file) {
        return ResponseEntity.status(201).body(ApiResponse.success("Campaign video uploaded", service.uploadForSupport(requestId, title, file)));
    }

    @DeleteMapping("/videos/{videoId}")
    public ApiResponse<Void> delete(@PathVariable UUID videoId) {
        service.delete(videoId);
        return ApiResponse.success("Campaign video deleted");
    }

    @GetMapping("/videos/{videoId}/file")
    public ResponseEntity<Resource> file(@PathVariable UUID videoId) {
        AiContent video = service.adminVideo(videoId);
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
