package com.consumely.backend.dto.request;

import jakarta.validation.constraints.PositiveOrZero;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateProductRequest {

    private String name;

    private String brand;

    private String category;

    @PositiveOrZero(message = "Quantity cannot be negative")
    private BigDecimal quantity;

    @PositiveOrZero(message = "Pack size cannot be negative")
    private BigDecimal packSize;

    private String unit;

    @PositiveOrZero(message = "Purchase price cannot be negative")
    private BigDecimal purchasePrice;

    private LocalDate purchaseDate;

    private LocalDate expirationDate;

    @PositiveOrZero(message = "Daily usage cannot be negative")
    private BigDecimal dailyUsage;

    @PositiveOrZero(message = "Packs bought cannot be negative")
    private Integer packsBought;

    private LocalDate openedDate;

    private String productImage;

    private String notes;
}
