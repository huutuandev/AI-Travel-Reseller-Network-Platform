package com.aitravel.reseller.repository;

import com.aitravel.reseller.entity.CampaignSupportRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;
import java.util.UUID;

public interface CampaignSupportRequestRepository extends JpaRepository<CampaignSupportRequest, UUID>, JpaSpecificationExecutor<CampaignSupportRequest> {
    Optional<CampaignSupportRequest> findByIdAndMerchant_Id(UUID id, UUID merchantId);
}
