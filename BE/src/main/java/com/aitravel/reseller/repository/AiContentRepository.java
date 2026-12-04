package com.aitravel.reseller.repository;

import com.aitravel.reseller.entity.AiContent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AiContentRepository extends JpaRepository<AiContent, UUID> {
    List<AiContent> findByCampaignId(UUID campaignId);
    List<AiContent> findByGenerationStatus(String generationStatus);
    List<AiContent> findByCampaign_IdAndContentTypeAndGenerationStatusAndStorageKeyIsNotNullOrderByCreatedAtDesc(UUID campaignId, String contentType, String generationStatus);
    List<AiContent> findByCampaign_Product_Merchant_IdAndContentTypeAndGenerationStatusAndStorageKeyIsNotNullOrderByCreatedAtDesc(UUID merchantId, String contentType, String generationStatus);
    List<AiContent> findByCampaign_IdAndSupportRequestIsNotNullAndContentTypeAndStorageKeyIsNotNull(UUID campaignId, String contentType);
    List<AiContent> findBySupportRequest_IdAndStorageKeyIsNotNullOrderByCreatedAtDesc(UUID supportRequestId);
    boolean existsBySupportRequest_IdAndStorageKeyIsNotNull(UUID supportRequestId);
}
