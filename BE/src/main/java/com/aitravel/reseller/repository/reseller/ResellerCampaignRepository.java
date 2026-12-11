package com.aitravel.reseller.repository.reseller;

import com.aitravel.reseller.dto.respone.reseller.CampaignResponse;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Repository
@RequiredArgsConstructor
public class ResellerCampaignRepository {

    private final NamedParameterJdbcTemplate jdbc;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final String SELECT_CAMPAIGN = """
            SELECT
                c.id,
                c.title,
                c.description,
                c.status,
                c.commission_type,
                c.commission_rate,
                c.commission_currency,
                c.start_date,
                c.end_date,
                p.destination_code,
                p.images AS product_images
            FROM travel_v2.campaigns c
            JOIN travel_v2.products p ON p.id = c.product_id
            """;

    public List<CampaignResponse> findAllCampaigns() {
        String sql = SELECT_CAMPAIGN + " ORDER BY c.created_at DESC";
        return jdbc.query(sql, (rs, rowNum) -> mapCampaign(rs));
    }

    public Optional<CampaignResponse> findById(UUID campaignId) {
        String sql = SELECT_CAMPAIGN + " WHERE c.id = :campaignId";
        List<CampaignResponse> result = jdbc.query(
                sql,
                Map.of("campaignId", campaignId),
                (rs, rowNum) -> mapCampaign(rs));
        return result.stream().findFirst();
    }

    private CampaignResponse mapCampaign(ResultSet rs) throws SQLException {
        return new CampaignResponse(
                rs.getObject("id", UUID.class),
                rs.getString("title"),
                rs.getString("description"),
                rs.getString("status"),
                rs.getString("commission_type"),
                rs.getBigDecimal("commission_rate"),
                rs.getString("commission_currency"),
                rs.getTimestamp("start_date") == null
                        ? null
                        : rs.getTimestamp("start_date").toInstant(),
                rs.getTimestamp("end_date") == null
                        ? null
                        : rs.getTimestamp("end_date").toInstant(),
                rs.getString("destination_code"),
                parseProductImages(rs.getString("product_images")));
    }

    private List<String> parseProductImages(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            return List.of();
        }
        try {
            List<Object> items = objectMapper.readValue(
                    rawJson,
                    new TypeReference<List<Object>>() {}
            );
            List<String> urls = new ArrayList<>();
            for (Object item : items) {
                if (item instanceof String s && !s.isBlank()) {
                    urls.add(s.trim());
                } else if (item instanceof Map<?, ?> map && map.get("url") instanceof String s && !s.isBlank()) {
                    urls.add(s.trim());
                }
            }
            return List.copyOf(urls);
        } catch (Exception ignored) {
            return List.of();
        }
    }
}