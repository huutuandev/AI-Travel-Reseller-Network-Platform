package com.aitravel.reseller.service.merchant;

import com.aitravel.reseller.dto.request.merchant.CampaignSupportRequestDtos;
import com.aitravel.reseller.entity.Campaign;
import com.aitravel.reseller.entity.CampaignSupportRequest;
import com.aitravel.reseller.entity.Merchant;
import com.aitravel.reseller.exception.ResourceNotFoundException;
import com.aitravel.reseller.repository.CampaignRepository;
import com.aitravel.reseller.repository.CampaignSupportRequestRepository;
import com.aitravel.reseller.repository.MerchantRepository;
import com.aitravel.reseller.security.user.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MerchantCampaignSupportRequestService {
    private final CampaignSupportRequestRepository requestRepository;
    private final CampaignRepository campaignRepository;
    private final MerchantRepository merchantRepository;
    private final JdbcTemplate jdbcTemplate;

    @Transactional(readOnly = true)
    public CampaignSupportRequestDtos.PageResponse list(int page, int size, String status, CustomUserDetails user) {
        Merchant merchant = requireMerchant(user);
        validatePage(page, size);
        String normalizedStatus = normalizeStatus(status);
        Specification<CampaignSupportRequest> spec = (root, query, cb) -> {
            var predicates = new java.util.ArrayList<jakarta.persistence.criteria.Predicate>();
            predicates.add(cb.equal(root.get("merchant").get("id"), merchant.getId()));
            if (!normalizedStatus.isEmpty()) predicates.add(cb.equal(root.get("status"), normalizedStatus));
            return cb.and(predicates.toArray(jakarta.persistence.criteria.Predicate[]::new));
        };
        var result = requestRepository.findAll(spec, PageRequest.of(page, size, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.asc("id"))));
        return new CampaignSupportRequestDtos.PageResponse(result.getContent().stream().map(MerchantCampaignSupportRequestService::toResponse).toList(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional
    public CampaignSupportRequestDtos.RequestResponse create(CampaignSupportRequestDtos.CreateRequest request, CustomUserDetails user) {
        Merchant merchant = requireMerchant(user);
        Campaign campaign = campaignRepository.findByIdAndProduct_Merchant_Id(request.campaignId(), merchant.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
        CampaignSupportRequest entity = CampaignSupportRequest.builder()
                .merchant(merchant).campaign(campaign).description(request.description().trim()).status("PENDING").build();
        CampaignSupportRequest saved = requestRepository.save(entity);
        recordEvent(saved, user.getId(), "SUPPORT_REQUEST_CREATED", null, "PENDING", saved.getDescription());
        return toResponse(saved);
    }

    @Transactional
    public CampaignSupportRequestDtos.RequestResponse cancel(UUID id, CustomUserDetails user) {
        Merchant merchant = requireMerchant(user);
        CampaignSupportRequest entity = requestRepository.findByIdAndMerchant_Id(id, merchant.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Support request not found"));
        if (!"PENDING".equals(entity.getStatus())) throw new IllegalStateException("Only pending requests can be cancelled");
        entity.setStatus("CANCELLED");
        entity.setCancelledAt(Instant.now());
        recordEvent(entity, user.getId(), "SUPPORT_REQUEST_CANCELLED", "PENDING", "CANCELLED", null);
        return toResponse(entity);
    }

    private Merchant requireMerchant(CustomUserDetails user) {
        if (user == null) throw new AccessDeniedException("Merchant account is required");
        Merchant merchant = merchantRepository.findByUserId(user.getId())
                .orElseThrow(() -> new AccessDeniedException("This user is not linked to a merchant"));
        if (!"ACTIVE".equals(merchant.getStatus())) throw new AccessDeniedException("Merchant account is not active");
        return merchant;
    }

    public static CampaignSupportRequestDtos.RequestResponse toResponse(CampaignSupportRequest request) {
        Campaign campaign = request.getCampaign();
        Merchant merchant = request.getMerchant();
        return new CampaignSupportRequestDtos.RequestResponse(request.getId(), request.getStatus(), request.getDescription(), request.getAdminNote(),
                request.getCreatedAt(), request.getUpdatedAt(), request.getCancelledAt(), request.getResolvedAt(), campaign.getId(), campaign.getTitle(), campaign.getDescription(), campaign.getTermsText(), campaign.getStatus(),
                campaign.getStartDate(), campaign.getEndDate(), campaign.getCommissionType(), campaign.getCommissionRate(), campaign.getCommissionCurrency(), campaign.getProduct().getTitle(),
                merchant.getId(), merchant.getName(), merchant.getContactEmail());
    }

    public static void validatePage(int page, int size) {
        if (page < 0 || size < 1 || size > 100) throw new IllegalArgumentException("Invalid page or size");
    }

    public static String normalizeStatus(String status) {
        String normalized = status == null ? "" : status.trim().toUpperCase(Locale.ROOT);
        if (!normalized.isEmpty() && !Set.of("PENDING", "IN_PROGRESS", "COMPLETED", "REJECTED", "CANCELLED").contains(normalized)) throw new IllegalArgumentException("Invalid support request status");
        return normalized;
    }

    public void recordEvent(CampaignSupportRequest request, UUID actorId, String eventType, String previousStatus, String newStatus, String reason) {
        String safeReason = reason == null ? null : reason.substring(0, Math.min(reason.length(), 1000));
        jdbcTemplate.update("""
                INSERT INTO platform_events(merchant_id, actor_user_id, event_type, area, result, previous_status, new_status, reason)
                VALUES (?, ?, ?, 'SUPPORT_REQUESTS', 'SUCCESS', ?, ?, ?)
                """, request.getMerchant().getId(), actorId, eventType, previousStatus, newStatus, safeReason);
    }
}
