package com.consumely.backend.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductResponse {

    private UUID id;
    private String name;
    private String brand;
    private String category;
    private BigDecimal quantity;
    private BigDecimal packSize;
    private String unit;
    private BigDecimal purchasePrice;
    private LocalDate purchaseDate;
    private LocalDate expirationDate;
    private BigDecimal dailyUsage;
    private Integer packsBought;
    private LocalDate openedDate;
    private String productImage;
    private String notes;
    private Integer estimatedDaysLeft;
    private String stockStatus;
    private Instant createdAt;
    private Instant updatedAt;
}
