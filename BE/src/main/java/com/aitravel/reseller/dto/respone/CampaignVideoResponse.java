package com.aitravel.reseller.dto.respone;

import java.time.Instant;
import java.util.UUID;

public record CampaignVideoResponse(
        UUID id,
        UUID campaignId,
        String campaignTitle,
        UUID supportRequestId,
        String title,
        String originalFileName,
        String mediaType,
        long fileSizeBytes,
        Instant createdAt
) {}
