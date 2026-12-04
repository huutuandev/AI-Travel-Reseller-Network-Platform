package com.aitravel.reseller.dto.request.merchant;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

public final class CampaignSupportRequestDtos {
    private CampaignSupportRequestDtos() {}

    public record CreateRequest(
            @jakarta.validation.constraints.NotNull UUID campaignId,
            @NotBlank @Size(max = 5000) String description
    ) {}

    public record StatusRequest(
            @NotBlank String status,
            @Size(max = 5000) String adminNote
    ) {}

    public record PageResponse(List<RequestResponse> content, int number, int size, long totalElements, int totalPages) {}

    public record RequestResponse(
            UUID id, String status, String description, String adminNote,
            Instant createdAt, Instant updatedAt, Instant cancelledAt, Instant resolvedAt,
            UUID campaignId, String campaignTitle, String campaignDescription, String campaignTermsText, String campaignStatus,
            Instant campaignStartDate, Instant campaignEndDate, String campaignCommissionType,
            BigDecimal campaignCommissionRate, String campaignCommissionCurrency, String productTitle,
            UUID merchantId, String merchantName, String merchantEmail
    ) {}
}
