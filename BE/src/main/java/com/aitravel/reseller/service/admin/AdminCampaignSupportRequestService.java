package com.aitravel.reseller.service.admin;

import com.aitravel.reseller.dto.request.merchant.CampaignSupportRequestDtos;
import com.aitravel.reseller.entity.CampaignSupportRequest;
import com.aitravel.reseller.exception.ResourceNotFoundException;
import com.aitravel.reseller.repository.CampaignSupportRequestRepository;
import com.aitravel.reseller.repository.AiContentRepository;
import com.aitravel.reseller.security.user.CustomUserDetails;
import com.aitravel.reseller.service.merchant.MerchantCampaignSupportRequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminCampaignSupportRequestService {
    private final CampaignSupportRequestRepository repository;
    private final AiContentRepository videoRepository;
    private final JdbcTemplate jdbcTemplate;

    @Transactional(readOnly = true)
    public CampaignSupportRequestDtos.PageResponse list(int page, int size, String status) {
        MerchantCampaignSupportRequestService.validatePage(page, size);
        String normalized = MerchantCampaignSupportRequestService.normalizeStatus(status);
        Specification<CampaignSupportRequest> spec = (root, query, cb) -> normalized.isEmpty() ? cb.conjunction() : cb.equal(root.get("status"), normalized);
        var result = repository.findAll(spec, PageRequest.of(page, size, Sort.by(Sort.Order.asc("status"), Sort.Order.desc("createdAt"), Sort.Order.asc("id"))));
        return new CampaignSupportRequestDtos.PageResponse(result.getContent().stream().map(MerchantCampaignSupportRequestService::toResponse).toList(), result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    @Transactional
    public CampaignSupportRequestDtos.RequestResponse update(UUID id, CampaignSupportRequestDtos.StatusRequest request, CustomUserDetails admin) {
        CampaignSupportRequest entity = repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Support request not found"));
        String next = request.status().trim().toUpperCase(java.util.Locale.ROOT);
        if (!java.util.Set.of("IN_PROGRESS", "COMPLETED", "REJECTED").contains(next)) throw new IllegalArgumentException("Invalid admin status");
        if (!java.util.Set.of("PENDING", "IN_PROGRESS").contains(entity.getStatus())) throw new IllegalStateException("This support request is already closed");
        if ("PENDING".equals(entity.getStatus()) && "COMPLETED".equals(next)) throw new IllegalStateException("A request must be taken in progress before completion");
        if ("COMPLETED".equals(next) && !repositoryHasVideo(entity.getId())) throw new IllegalStateException("Attach a campaign video before completing this support request");
        String previous = entity.getStatus();
        entity.setStatus(next);
        entity.setAdminNote(request.adminNote() == null || request.adminNote().isBlank() ? null : request.adminNote().trim());
        entity.setResolvedAt("COMPLETED".equals(next) || "REJECTED".equals(next) ? Instant.now() : null);
        jdbcTemplate.update("""
                INSERT INTO platform_events(merchant_id, actor_user_id, event_type, area, result, previous_status, new_status, reason)
                VALUES (?, ?, 'SUPPORT_REQUEST_STATUS_CHANGED', 'SUPPORT_REQUESTS', 'SUCCESS', ?, ?, ?)
                """, entity.getMerchant().getId(), admin.getId(), previous, next, entity.getAdminNote() == null ? null : entity.getAdminNote().substring(0, Math.min(entity.getAdminNote().length(), 1000)));
        return MerchantCampaignSupportRequestService.toResponse(entity);
    }

    private boolean repositoryHasVideo(UUID requestId) {
        return videoRepository.existsBySupportRequest_IdAndStorageKeyIsNotNull(requestId);
    }
}
