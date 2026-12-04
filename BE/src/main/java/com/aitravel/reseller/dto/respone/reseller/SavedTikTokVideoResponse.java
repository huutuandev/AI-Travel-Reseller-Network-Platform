package com.aitravel.reseller.dto.respone.reseller;

import java.util.UUID;

public record SavedTikTokVideoResponse(
        String id,
        String title,
        String shareUrl,
        Long viewCount,
        Long likeCount,
        Long commentCount,
        Long shareCount,
        UUID campaignApplicationId,
        UUID socialAccountId) {
}
