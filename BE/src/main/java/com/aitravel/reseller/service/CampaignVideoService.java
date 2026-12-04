package com.aitravel.reseller.service;

import com.aitravel.reseller.dto.respone.CampaignVideoResponse;
import com.aitravel.reseller.entity.AiContent;
import com.aitravel.reseller.entity.Campaign;
import com.aitravel.reseller.entity.CampaignSupportRequest;
import com.aitravel.reseller.entity.Merchant;
import com.aitravel.reseller.exception.ResourceNotFoundException;
import com.aitravel.reseller.repository.AiContentRepository;
import com.aitravel.reseller.repository.CampaignRepository;
import com.aitravel.reseller.repository.CampaignSupportRequestRepository;
import com.aitravel.reseller.repository.MerchantRepository;
import com.aitravel.reseller.security.user.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CampaignVideoService {
    private final AiContentRepository contentRepository;
    private final CampaignRepository campaignRepository;
    private final CampaignSupportRequestRepository supportRepository;
    private final MerchantRepository merchantRepository;
    private final CampaignVideoStorageService storage;

    @Transactional
    public CampaignVideoResponse uploadForSupport(UUID requestId, String title, MultipartFile file) {
        CampaignSupportRequest support = supportRepository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Support request not found"));
        if (!"IN_PROGRESS".equals(support.getStatus())) throw new IllegalStateException("Accept the support request before attaching a video");
        return save(support.getCampaign(), support, title, file);
    }

    @Transactional
    public CampaignVideoResponse uploadForCampaign(UUID campaignId, String title, MultipartFile file, CustomUserDetails user) {
        Merchant merchant = requireMerchant(user);
        Campaign campaign = campaignRepository.findByIdAndProduct_Merchant_Id(campaignId, merchant.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
        return save(campaign, null, title, file);
    }

    @Transactional(readOnly = true)
    public List<CampaignVideoResponse> adminList(UUID requestId) {
        if (!supportRepository.existsById(requestId)) throw new ResourceNotFoundException("Support request not found");
        return contentRepository.findBySupportRequest_IdAndStorageKeyIsNotNullOrderByCreatedAtDesc(requestId).stream().map(this::response).toList();
    }

    @Transactional
    public void delete(UUID id) {
        AiContent video = findVideo(id);
        contentRepository.delete(video);
        storage.delete(video.getStorageKey());
    }

    @Transactional
    public void merchantDelete(UUID id, CustomUserDetails user) {
        Merchant merchant = requireMerchant(user);
        AiContent video = findVideo(id);
        if (video.getCampaign() == null
                || !video.getCampaign().getProduct().getMerchant().getId().equals(merchant.getId())) {
            throw new ResourceNotFoundException("Video not found");
        }
        contentRepository.delete(video);
        storage.delete(video.getStorageKey());
    }

    @Transactional(readOnly = true)
    public List<CampaignVideoResponse> merchantList(UUID campaignId, CustomUserDetails user) {
        Merchant merchant = requireMerchant(user);
        Campaign campaign = campaignRepository.findByIdAndProduct_Merchant_Id(campaignId, merchant.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
        return contentRepository.findByCampaign_IdAndContentTypeAndGenerationStatusAndStorageKeyIsNotNullOrderByCreatedAtDesc(campaign.getId(), "VIDEO", "COMPLETED").stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public List<CampaignVideoResponse> merchantLibrary(CustomUserDetails user) {
        Merchant merchant = requireMerchant(user);
        return contentRepository.findByCampaign_Product_Merchant_IdAndContentTypeAndGenerationStatusAndStorageKeyIsNotNullOrderByCreatedAtDesc(merchant.getId(), "VIDEO", "COMPLETED").stream().map(this::response).toList();
    }

    @Transactional(readOnly = true)
    public AiContent merchantVideo(UUID videoId, CustomUserDetails user) {
        Merchant merchant = requireMerchant(user);
        AiContent video = findVideo(videoId);
        if (video.getCampaign() == null || !"COMPLETED".equals(video.getGenerationStatus()) || !video.getCampaign().getProduct().getMerchant().getId().equals(merchant.getId())) throw new ResourceNotFoundException("Video not found");
        return video;
    }

    @Transactional(readOnly = true)
    public AiContent adminVideo(UUID videoId) { return findVideo(videoId); }

    private CampaignVideoResponse save(Campaign campaign, CampaignSupportRequest support, String rawTitle, MultipartFile file) {
        String title = rawTitle == null ? "" : rawTitle.trim();
        if (title.isBlank() || title.length() > 255) throw new IllegalArgumentException("Video title must contain 1 to 255 characters");
        String originalName = file.getOriginalFilename() == null ? "video" : java.nio.file.Path.of(file.getOriginalFilename()).getFileName().toString();
        if (originalName.length() > 255) originalName = originalName.substring(originalName.length() - 255);
        CampaignVideoStorageService.StoredVideo stored = storage.store(file);
        try {
            List<AiContent> previousSupportVideos = support == null ? List.of() : contentRepository
                    .findByCampaign_IdAndSupportRequestIsNotNullAndContentTypeAndStorageKeyIsNotNull(campaign.getId(), "VIDEO");
            AiContent content = new AiContent();
            content.setCampaign(campaign);
            content.setSupportRequest(support);
            content.setTitle(title);
            content.setContentType("VIDEO");
            content.setGenerationStatus("COMPLETED");
            content.setOriginalFileName(originalName);
            content.setMediaType(stored.mediaType());
            content.setFileSizeBytes(stored.fileSizeBytes());
            content.setStorageKey(stored.storageKey());
            content.setPublishedAt(Instant.now());
            AiContent saved = contentRepository.save(content);
            saved.setMediaUrl("/api/v1/merchant/campaign-videos/" + saved.getId() + "/file");
            CampaignVideoResponse response = response(contentRepository.saveAndFlush(saved));
            if (!previousSupportVideos.isEmpty()) {
                previousSupportVideos.forEach(previous -> previous.setGenerationStatus("SUPERSEDED"));
                contentRepository.saveAllAndFlush(previousSupportVideos);
            }
            return response;
        } catch (RuntimeException error) {
            storage.delete(stored.storageKey());
            throw error;
        }
    }

    private AiContent findVideo(UUID id) {
        AiContent video = contentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Video not found"));
        if (!"VIDEO".equals(video.getContentType()) || video.getStorageKey() == null) throw new ResourceNotFoundException("Video not found");
        return video;
    }

    private Merchant requireMerchant(CustomUserDetails user) {
        if (user == null) throw new AccessDeniedException("Merchant account is required");
        Merchant merchant = merchantRepository.findByUserId(user.getId()).orElseThrow(() -> new AccessDeniedException("This user is not linked to a merchant"));
        if (!"ACTIVE".equals(merchant.getStatus())) throw new AccessDeniedException("Merchant account is not active");
        return merchant;
    }

    private CampaignVideoResponse response(AiContent content) {
        return new CampaignVideoResponse(content.getId(), content.getCampaign().getId(), content.getCampaign().getTitle(), content.getSupportRequest() == null ? null : content.getSupportRequest().getId(), content.getTitle(), content.getOriginalFileName(), content.getMediaType(), content.getFileSizeBytes() == null ? 0 : content.getFileSizeBytes(), content.getCreatedAt());
    }
}
