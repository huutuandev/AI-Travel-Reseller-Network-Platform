package com.aitravel.reseller.controller.publicapi;

import com.aitravel.reseller.service.merchant.ProductImageStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/v1/public/product-images")
@RequiredArgsConstructor
@Tag(name = "Public product images")
public class PublicProductImageController {

    private final ProductImageStorageService storageService;

    @GetMapping("/{fileName}")
    @PreAuthorize("permitAll()")
    @Operation(summary = "Serve uploaded product image")
    public ResponseEntity<Resource> getImage(@PathVariable String fileName) {
        var loaded = storageService.load(fileName);
        return ResponseEntity.ok()
                .contentType(loaded.mediaType())
                .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                .body(loaded.resource());
    }
}
