package com.consumely.backend.entity;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(
    name = "products",
    indexes = {
        @Index(name = "idx_products_category", columnList = "category"),
        @Index(name = "idx_products_name", columnList = "name"),
        @Index(name = "idx_products_brand", columnList = "brand"),
        @Index(name = "idx_products_user_id", columnList = "user_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "id", updatable = false, nullable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @NotBlank(message = "Product name cannot be blank")
    @Size(max = 150, message = "Product name cannot exceed 150 characters")
    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Size(max = 100, message = "Brand cannot exceed 100 characters")
    @Column(name = "brand", length = 100)
    private String brand;

    @NotBlank(message = "Category cannot be blank")
    @Size(max = 50, message = "Category cannot exceed 50 characters")
    @Column(name = "category", nullable = false, length = 50)
    private String category;

    @NotNull(message = "Quantity cannot be null")
    @PositiveOrZero(message = "Quantity cannot be negative")
    @Column(name = "quantity", nullable = false, precision = 12, scale = 2)
    private BigDecimal quantity;

    @PositiveOrZero(message = "Pack size cannot be negative")
    @Column(name = "pack_size", precision = 12, scale = 2)
    private BigDecimal packSize;

    @NotBlank(message = "Unit cannot be blank")
    @Size(max = 20, message = "Unit cannot exceed 20 characters")
    @Column(name = "unit", nullable = false, length = 20)
    private String unit;

    @NotNull(message = "Purchase price cannot be null")
    @PositiveOrZero(message = "Purchase price cannot be negative")
    @Column(name = "purchase_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal purchasePrice;

    @NotNull(message = "Purchase date cannot be null")
    @Column(name = "purchase_date", nullable = false)
    private LocalDate purchaseDate;

    @Column(name = "expiration_date")
    private LocalDate expirationDate;

    @PositiveOrZero(message = "Daily usage cannot be negative")
    @Column(name = "daily_usage", precision = 12, scale = 2)
    private BigDecimal dailyUsage;

    @PositiveOrZero(message = "Packs bought cannot be negative")
    @Column(name = "packs_bought")
    @Builder.Default
    private Integer packsBought = 1;

    @Column(name = "opened_date")
    private LocalDate openedDate;

    @Column(name = "product_image", columnDefinition = "TEXT")
    private String productImage;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
