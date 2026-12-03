package com.aitravel.reseller.dto.respone.reseller;

import java.time.Instant;
import java.util.UUID;

public record SocialVideoMetricsResponse(
        UUID id,
        UUID socialAccountId,
        String title,
        long viewCount,
        long likeCount,
        long commentCount,
        long shareCount,
        String metricsStatus,
        Instant metricsFetchedAt) {
}
