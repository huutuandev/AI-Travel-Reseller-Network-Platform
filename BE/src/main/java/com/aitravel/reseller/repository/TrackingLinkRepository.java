package com.aitravel.reseller.repository;

import com.aitravel.reseller.entity.TrackingLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface TrackingLinkRepository extends JpaRepository<TrackingLink, UUID> {
    Optional<TrackingLink> findByTrackingCode(String trackingCode);
    Optional<TrackingLink> findByCampaignApplicationIdAndResellerId(UUID campaignApplicationId, UUID resellerId);

    @Modifying(flushAutomatically = true)
    @Transactional
    @Query("""
            UPDATE TrackingLink link
            SET link.clickCount = link.clickCount + 1
            WHERE link.id = :id
              AND link.status = 'ACTIVE'
            """)
    int incrementClickCountIfActive(@Param("id") UUID id);
}
