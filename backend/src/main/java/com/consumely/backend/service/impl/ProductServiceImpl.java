package com.consumely.backend.service.impl;

import com.consumely.backend.dto.request.CreateProductRequest;
import com.consumely.backend.dto.request.UpdateProductRequest;
import com.consumely.backend.dto.response.ProductResponse;
import com.consumely.backend.entity.Product;
import com.consumely.backend.entity.User;
import com.consumely.backend.exception.ResourceNotFoundException;
import com.consumely.backend.repository.ProductRepository;
import com.consumely.backend.security.CurrentUserService;
import com.consumely.backend.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CurrentUserService currentUserService;

    @Override
    public List<ProductResponse> getAllProducts(String search, String category) {
        UUID userId = currentUserService.getCurrentUserOrThrow().getId();
        boolean hasSearch = search != null && !search.trim().isEmpty();
        boolean hasCategory = category != null && !category.trim().isEmpty() && !category.equalsIgnoreCase("All");

        List<Product> products;
        if (hasSearch && hasCategory) {
            products = productRepository.searchByNameOrBrandAndCategoryAndUserId(search.trim(), category.trim(), userId);
        } else if (hasSearch) {
            products = productRepository.searchByNameOrBrandAndUserId(search.trim(), userId);
        } else if (hasCategory) {
            products = productRepository.findByUserIdAndCategoryIgnoreCase(userId, category.trim());
        } else {
            products = productRepository.findAllByUserIdOrderByCreatedAtDesc(userId);
        }

        return products.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public ProductResponse getProductById(UUID id) {
        Product product = findProductOrThrow(id);
        return mapToResponse(product);
    }

    @Override
    @Transactional
    public ProductResponse createProduct(CreateProductRequest request) {
        if (request.getExpirationDate() != null && request.getPurchaseDate() != null &&
                request.getExpirationDate().isBefore(request.getPurchaseDate())) {
            throw new IllegalArgumentException("Expiration date cannot be earlier than purchase date");
        }

        User currentUser = currentUserService.getCurrentUserOrThrow();

        BigDecimal packSize = request.getPackSize() != null && request.getPackSize().compareTo(BigDecimal.ZERO) > 0
                ? request.getPackSize()
                : (request.getQuantity() != null && request.getQuantity().compareTo(BigDecimal.ZERO) > 0
                    ? request.getQuantity()
                    : BigDecimal.ONE);

        Product product = Product.builder()
                .name(request.getName().trim())
                .brand(request.getBrand() != null && !request.getBrand().trim().isEmpty() ? request.getBrand().trim() : null)
                .category(request.getCategory().trim())
                .quantity(request.getQuantity())
                .packSize(packSize)
                .unit(request.getUnit().trim())
                .purchasePrice(request.getPurchasePrice())
                .purchaseDate(request.getPurchaseDate())
                .expirationDate(request.getExpirationDate())
                .dailyUsage(request.getDailyUsage() != null ? request.getDailyUsage() : BigDecimal.ZERO)
                .packsBought(request.getPacksBought() != null && request.getPacksBought() > 0 ? request.getPacksBought() : 1)
                .openedDate(request.getOpenedDate())
                .productImage(request.getProductImage())
                .notes(request.getNotes())
                .user(currentUser)
                .build();

        Product saved = productRepository.save(product);
        return mapToResponse(saved);
    }

    @Override
    @Transactional
    public ProductResponse updateProduct(UUID id, UpdateProductRequest request) {
        Product product = findProductOrThrow(id);

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            product.setName(request.getName().trim());
        }
        if (request.getBrand() != null) {
            product.setBrand(request.getBrand().trim().isEmpty() ? null : request.getBrand().trim());
        }
        if (request.getCategory() != null && !request.getCategory().trim().isEmpty()) {
            product.setCategory(request.getCategory().trim());
        }
        if (request.getQuantity() != null) {
            product.setQuantity(request.getQuantity());
        }
        if (request.getPackSize() != null && request.getPackSize().compareTo(BigDecimal.ZERO) > 0) {
            product.setPackSize(request.getPackSize());
        }
        if (product.getPackSize() == null || product.getPackSize().compareTo(BigDecimal.ZERO) <= 0) {
            if (product.getQuantity() != null && product.getQuantity().compareTo(BigDecimal.ZERO) > 0) {
                product.setPackSize(product.getQuantity());
            } else {
                product.setPackSize(BigDecimal.ONE);
            }
        }
        if (request.getUnit() != null && !request.getUnit().trim().isEmpty()) {
            product.setUnit(request.getUnit().trim());
        }
        if (request.getPurchasePrice() != null) {
            product.setPurchasePrice(request.getPurchasePrice());
        }
        if (request.getPurchaseDate() != null) {
            product.setPurchaseDate(request.getPurchaseDate());
        }
        if (request.getExpirationDate() != null) {
            product.setExpirationDate(request.getExpirationDate());
        }
        if (request.getDailyUsage() != null) {
            product.setDailyUsage(request.getDailyUsage());
        }
        if (request.getPacksBought() != null) {
            product.setPacksBought(request.getPacksBought());
        }
        if (request.getOpenedDate() != null) {
            product.setOpenedDate(request.getOpenedDate());
        }
        if (request.getProductImage() != null) {
            product.setProductImage(request.getProductImage().trim().isEmpty() ? null : request.getProductImage().trim());
        }
        if (request.getNotes() != null) {
            product.setNotes(request.getNotes());
        }

        if (product.getExpirationDate() != null && product.getPurchaseDate() != null &&
                product.getExpirationDate().isBefore(product.getPurchaseDate())) {
            if (request.getExpirationDate() != null) {
                throw new IllegalArgumentException("Expiration date cannot be earlier than purchase date");
            } else {
                product.setExpirationDate(product.getPurchaseDate().plusYears(1));
            }
        }

        Product updated = productRepository.save(product);
        return mapToResponse(updated);
    }

    @Override
    @Transactional
    public void deleteProduct(UUID id) {
        Product product = findProductOrThrow(id);
        productRepository.delete(product);
    }

    private Product findProductOrThrow(UUID id) {
        User currentUser = currentUserService.getCurrentUserOrThrow();
        return productRepository.findByIdAndUserId(id, currentUser.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Product with ID " + id + " not found"));
    }

    private ProductResponse mapToResponse(Product product) {
        BigDecimal singlePackSize = product.getPackSize() != null && product.getPackSize().compareTo(BigDecimal.ZERO) > 0
                ? product.getPackSize()
                : (product.getQuantity() != null && product.getQuantity().compareTo(BigDecimal.ZERO) > 0
                    ? product.getQuantity()
                    : BigDecimal.ONE);

        int packs = (product.getPacksBought() != null && product.getPacksBought() > 0) ? product.getPacksBought() : 1;
        int stashPacks = Math.max(0, packs - 1);
        BigDecimal stashQty = singlePackSize.multiply(BigDecimal.valueOf(stashPacks));
        BigDecimal currentQty = product.getQuantity() != null ? product.getQuantity() : BigDecimal.ZERO;
        BigDecimal totalQty = currentQty.add(stashQty);

        Integer daysLeft = null;
        if (product.getDailyUsage() != null && product.getDailyUsage().compareTo(BigDecimal.ZERO) > 0) {
            daysLeft = totalQty
                    .divide(product.getDailyUsage(), 0, RoundingMode.FLOOR)
                    .intValue();
        }

        String stockStatus;
        if (currentQty.compareTo(BigDecimal.ZERO) <= 0 && stashPacks <= 0) {
            stockStatus = "Out of Stock";
        } else if (daysLeft != null && daysLeft <= 7) {
            stockStatus = "Low Stock";
        } else {
            stockStatus = "In Stock";
        }

        return ProductResponse.builder()
                .id(product.getId())
                .name(product.getName())
                .brand(product.getBrand())
                .category(product.getCategory())
                .quantity(product.getQuantity())
                .packSize(singlePackSize)
                .unit(product.getUnit())
                .purchasePrice(product.getPurchasePrice())
                .purchaseDate(product.getPurchaseDate())
                .expirationDate(product.getExpirationDate())
                .dailyUsage(product.getDailyUsage())
                .packsBought(product.getPacksBought() != null ? product.getPacksBought() : 1)
                .openedDate(product.getOpenedDate())
                .productImage(product.getProductImage())
                .notes(product.getNotes())
                .estimatedDaysLeft(daysLeft)
                .stockStatus(stockStatus)
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }
}
