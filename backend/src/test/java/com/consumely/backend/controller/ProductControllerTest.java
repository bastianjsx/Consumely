package com.consumely.backend.controller;

import com.consumely.backend.dto.request.CreateProductRequest;
import com.consumely.backend.dto.request.UpdateProductRequest;
import com.consumely.backend.entity.User;
import com.consumely.backend.repository.ProductRepository;
import com.consumely.backend.repository.UserRepository;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@Transactional
class ProductControllerTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private ObjectMapper objectMapper;

    private MockMvc mockMvc;
    private User testUser;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();

        productRepository.deleteAll();
        userRepository.deleteAll();

        testUser = userRepository.save(User.builder()
                .googleSub("test-user-sub")
                .email("tester@consumely.app")
                .name("Tester User")
                .role("ROLE_USER")
                .build());
    }

    @Test
    @DisplayName("Verify /api/v1/products rejects anonymous access with 401")
    void shouldRejectUnauthenticatedAccess() throws Exception {
        mockMvc.perform(get("/api/v1/products"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Verify authenticated user can create and list products")
    @WithMockUser(username = "test-user-sub")
    void shouldCreateAndListProducts() throws Exception {
        CreateProductRequest request = CreateProductRequest.builder()
                .name("Hydro Boost Water Gel")
                .brand("Neutrogena")
                .category("Skincare")
                .quantity(new BigDecimal("50.00"))
                .packSize(new BigDecimal("50.00"))
                .unit("ml")
                .purchasePrice(new BigDecimal("210000.00"))
                .purchaseDate(LocalDate.now())
                .dailyUsage(new BigDecimal("1.00"))
                .packsBought(2)
                .notes("Hydrating face moisturizer")
                .build();

        MvcResult result = mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.name").value("Hydro Boost Water Gel"))
                .andExpect(jsonPath("$.brand").value("Neutrogena"))
                .andExpect(jsonPath("$.packSize").value(50.00))
                .andExpect(jsonPath("$.packsBought").value(2))
                .andExpect(jsonPath("$.stockStatus").value("In Stock"))
                .andReturn();

        mockMvc.perform(get("/api/v1/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Hydro Boost Water Gel"));
    }

    @Test
    @DisplayName("Verify product filtering by category and search")
    @WithMockUser(username = "test-user-sub")
    void shouldFilterByCategoryAndSearch() throws Exception {
        CreateProductRequest p1 = CreateProductRequest.builder()
                .name("Mineral Sunscreen SPF 50")
                .brand("La Roche-Posay")
                .category("Skincare")
                .quantity(new BigDecimal("50.00"))
                .unit("ml")
                .purchasePrice(new BigDecimal("350000.00"))
                .purchaseDate(LocalDate.now())
                .build();

        CreateProductRequest p2 = CreateProductRequest.builder()
                .name("Tea Tree Oil Shampoo")
                .brand("Paul Mitchell")
                .category("Haircare")
                .quantity(new BigDecimal("300.00"))
                .unit("ml")
                .purchasePrice(new BigDecimal("280000.00"))
                .purchaseDate(LocalDate.now())
                .build();

        mockMvc.perform(post("/api/v1/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(p1))).andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/products")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(p2))).andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/products").param("category", "Skincare"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Mineral Sunscreen SPF 50"));

        mockMvc.perform(get("/api/v1/products")
                        .param("category", "Haircare")
                        .param("search", "tea tree"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].name").value("Tea Tree Oil Shampoo"));
    }

    @Test
    @DisplayName("Verify product updating, stash calculations, and status updates")
    @WithMockUser(username = "test-user-sub")
    void shouldUpdateProductAndRecalculateStatus() throws Exception {
        CreateProductRequest createRequest = CreateProductRequest.builder()
                .name("Toothpaste")
                .brand("Sensodyne")
                .category("Oral Care")
                .quantity(new BigDecimal("100.00"))
                .packSize(new BigDecimal("100.00"))
                .unit("gr")
                .purchasePrice(new BigDecimal("45000.00"))
                .purchaseDate(LocalDate.now())
                .dailyUsage(new BigDecimal("2.00"))
                .packsBought(2)
                .build();

        String responseStr = mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        UUID productId = UUID.fromString(objectMapper.readTree(responseStr).get("id").asText());

        UpdateProductRequest updateRequest = UpdateProductRequest.builder()
                .quantity(BigDecimal.ZERO)
                .build();

        mockMvc.perform(put("/api/v1/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantity").value(0))
                .andExpect(jsonPath("$.packSize").value(100.00))
                .andExpect(jsonPath("$.stockStatus").value("In Stock"))
                .andExpect(jsonPath("$.estimatedDaysLeft").value(50));

        UpdateProductRequest depleteRequest = UpdateProductRequest.builder()
                .packsBought(1)
                .build();

        mockMvc.perform(put("/api/v1/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(depleteRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockStatus").value("Out of Stock"))
                .andExpect(jsonPath("$.estimatedDaysLeft").value(0));
    }

    @Test
    @DisplayName("Verify product deletion")
    @WithMockUser(username = "test-user-sub")
    void shouldDeleteProduct() throws Exception {
        CreateProductRequest createRequest = CreateProductRequest.builder()
                .name("Face Cleanser")
                .category("Skincare")
                .quantity(new BigDecimal("150.00"))
                .unit("ml")
                .purchasePrice(new BigDecimal("120000.00"))
                .purchaseDate(LocalDate.now())
                .build();

        String responseStr = mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        UUID productId = UUID.fromString(objectMapper.readTree(responseStr).get("id").asText());

        mockMvc.perform(delete("/api/v1/products/" + productId))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/products/" + productId))
                .andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("Verify validation error returns 400 Bad Request with field errors")
    @WithMockUser(username = "test-user-sub")
    void shouldReturn400OnValidationFailure() throws Exception {
        CreateProductRequest invalidRequest = CreateProductRequest.builder()
                .name("")
                .category("")
                .quantity(new BigDecimal("-10.00"))
                .unit("ml")
                .purchasePrice(new BigDecimal("-5.00"))
                .build();

        mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error").value("Validation Failed"))
                .andExpect(jsonPath("$.fieldErrors.name").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.quantity").isNotEmpty());
    }

    @Test
    @DisplayName("Verify restocking an expired product advances expiration date gracefully")
    @WithMockUser(username = "test-user-sub")
    void shouldGracefullyAdvanceExpirationOnRestock() throws Exception {
        LocalDate pastDate = LocalDate.now().minusDays(10);
        LocalDate expiredDate = LocalDate.now().minusDays(2);

        CreateProductRequest createRequest = CreateProductRequest.builder()
                .name("Vaseline Lip Balm")
                .brand("Vaseline")
                .category("Skincare")
                .quantity(BigDecimal.ZERO)
                .packSize(new BigDecimal("10.00"))
                .unit("gr")
                .purchasePrice(new BigDecimal("25000.00"))
                .purchaseDate(pastDate)
                .expirationDate(expiredDate)
                .packsBought(1)
                .build();

        String responseStr = mockMvc.perform(post("/api/v1/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createRequest)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();

        UUID productId = UUID.fromString(objectMapper.readTree(responseStr).get("id").asText());

        UpdateProductRequest restockUpdate = UpdateProductRequest.builder()
                .purchaseDate(LocalDate.now())
                .packsBought(2)
                .build();

        mockMvc.perform(put("/api/v1/products/" + productId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(restockUpdate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.packsBought").value(2))
                .andExpect(jsonPath("$.expirationDate").value(LocalDate.now().plusYears(1).toString()));
    }

    @Test
    @DisplayName("Verify /api/v1/products authenticates requests using Supabase Bearer JWT")
    void shouldAcceptValidSupabaseBearerToken() throws Exception {
        JWTClaimsSet claimsSet = new JWTClaimsSet.Builder()
                .subject("supabase-uuid-999")
                .issuer("https://test.supabase.co/auth/v1")
                .audience("authenticated")
                .claim("email", "supabase_user@consumely.app")
                .claim("user_metadata", Map.of("full_name", "Supabase Tester"))
                .expirationTime(new Date(System.currentTimeMillis() + 3600_000))
                .build();

        SignedJWT signedJWT = new SignedJWT(
                new JWSHeader(JWSAlgorithm.HS256),
                claimsSet
        );
        signedJWT.sign(new MACSigner("01234567890123456789012345678901".getBytes(StandardCharsets.UTF_8)));
        String token = signedJWT.serialize();

        mockMvc.perform(get("/api/v1/products")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());

        assertThat(userRepository.findBySupabaseId("supabase-uuid-999")).isPresent();
        User provisioned = userRepository.findBySupabaseId("supabase-uuid-999").get();
        assertThat(provisioned.getEmail()).isEqualTo("supabase_user@consumely.app");
        assertThat(provisioned.getName()).isEqualTo("Supabase Tester");
    }

    @Test
    @DisplayName("Verify forged Supabase Bearer JWT with wrong signature is rejected with 401")
    void shouldRejectForgedSupabaseJwt() throws Exception {
        JWTClaimsSet claimsSet = new JWTClaimsSet.Builder()
                .subject("supabase-uuid-999")
                .issuer("https://test.supabase.co/auth/v1")
                .audience("authenticated")
                .claim("email", "attacker@consumely.app")
                .expirationTime(new Date(System.currentTimeMillis() + 3600_000))
                .build();

        SignedJWT forgedJwt = new SignedJWT(
                new JWSHeader(JWSAlgorithm.HS256),
                claimsSet
        );
        forgedJwt.sign(new MACSigner("wrong-secret-key-000000000000000".getBytes(StandardCharsets.UTF_8)));

        mockMvc.perform(get("/api/v1/products")
                        .header("Authorization", "Bearer " + forgedJwt.serialize()))
                .andExpect(status().isUnauthorized());
    }
}
