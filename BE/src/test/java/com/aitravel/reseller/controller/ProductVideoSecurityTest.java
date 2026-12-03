package com.aitravel.reseller.controller;

import com.aitravel.reseller.controller.merchant.MerchantProductVideoController;
import com.aitravel.reseller.controller.reseller.ResellerProductVideoController;
import com.aitravel.reseller.exception.GlobalExceptionHandler;
import com.aitravel.reseller.repository.UserRepository;
import com.aitravel.reseller.security.SecurityConfig;
import com.aitravel.reseller.security.jwt.JwtAccessDeniedHandler;
import com.aitravel.reseller.security.jwt.JwtAuthenticationEntryPoint;
import com.aitravel.reseller.security.jwt.JwtAuthenticationFilter;
import com.aitravel.reseller.security.jwt.JwtUtil;
import com.aitravel.reseller.service.video.ProductVideoService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {MerchantProductVideoController.class, ResellerProductVideoController.class})
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class,
        JwtAuthenticationFilter.class, GlobalExceptionHandler.class})
class ProductVideoSecurityTest {
    private final String merchantVideos = "/api/v1/merchant/products/" + UUID.randomUUID() + "/videos";
    private final MockMultipartFile upload = new MockMultipartFile("file", "tour.mp4", "video/mp4", new byte[]{1});

    @Autowired private MockMvc mvc;
    @MockitoBean private ProductVideoService service;
    @MockitoBean private JwtUtil jwtUtil;
    @MockitoBean private UserRepository users;

    @Test
    void anonymousCannotUpload() throws Exception {
        mvc.perform(multipart(merchantVideos).file(upload)).andExpect(status().isUnauthorized());
        verifyNoInteractions(service);
    }

    @Test
    @WithMockUser(roles = "RESELLER")
    void resellerCannotUpload() throws Exception {
        mvc.perform(multipart(merchantVideos).file(upload)).andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }

    @Test
    @WithMockUser(roles = "RESELLER")
    void resellerCannotDeleteMerchantVideo() throws Exception {
        mvc.perform(delete(merchantVideos + "/" + UUID.randomUUID())).andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }

    @Test
    @WithMockUser(roles = "MERCHANT")
    void requiresMultipartUpload() throws Exception {
        mvc.perform(post(merchantVideos).contentType("video/mp4").content(new byte[]{1}))
                .andExpect(status().isUnsupportedMediaType());
        verifyNoInteractions(service);
    }

    @Test
    @WithMockUser(roles = "MERCHANT")
    void merchantCannotUseResellerRoutes() throws Exception {
        mvc.perform(get("/api/v1/reseller/campaigns/" + UUID.randomUUID() + "/videos"))
                .andExpect(status().isForbidden());
        verifyNoInteractions(service);
    }
}
