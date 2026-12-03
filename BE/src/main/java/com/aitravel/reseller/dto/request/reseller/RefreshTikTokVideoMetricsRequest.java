package com.aitravel.reseller.dto.request.reseller;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record RefreshTikTokVideoMetricsRequest(
        @NotBlank String postUrl,
        UUID socialAccountId,
        @NotNull UUID campaignApplicationId) {
}
