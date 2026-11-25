package com.consumely.backend.repository;

import com.consumely.backend.entity.Product;
import jakarta.persistence.EntityManager;
import jakarta.validation.ConstraintViolationException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

@SpringBootTest
@Transactional
class ProductRepositoryTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private ProductRepository productRepository;

    private Product sampleProduct;

    @BeforeEach
    void setUp() {
        productRepository.deleteAll();

        sampleProduct = Product.builder()
                .name("SPF 50+ Daily Sunscreen")
                .brand("La Roche-Posay")
                .category("Skincare")
                .quantity(new BigDecimal("50.00"))
                .unit("ml")
                .purchasePrice(new BigDecimal("360000.00"))
                .purchaseDate(LocalDate.of(2026, 10, 5))
                .expirationDate(LocalDate.of(2027, 10, 5))
                .dailyUsage(new BigDecimal("2.50"))
                .productImage("https://example.com/sunscreen.jpg")
                .notes("Daily matte fluid sunscreen")
                .build();
    }

    @Test
    @DisplayName("Test 1: Creating and persisting a product")
    void shouldCreateAndPersistProduct() {
        Product saved = productRepository.save(sampleProduct);
        entityManager.flush();

        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getUpdatedAt()).isNotNull();
        assertThat(saved.getName()).isEqualTo("SPF 50+ Daily Sunscreen");
        assertThat(saved.getBrand()).isEqualTo("La Roche-Posay");
        assertThat(saved.getCategory()).isEqualTo("Skincare");
        assertThat(saved.getQuantity()).isEqualByComparingTo("50.00");
        assertThat(saved.getPurchasePrice()).isEqualByComparingTo("360000.00");
    }

    @Test
    @DisplayName("Test 2: Retrieving products by ID, category, and search query")
    void shouldRetrieveProducts() {
        Product saved1 = productRepository.save(sampleProduct);

        Product shampoo = Product.builder()
                .name("Clarifying Shampoo")
                .brand("Olaplex")
                .category("Haircare")
                .quantity(new BigDecimal("250.00"))
                .unit("ml")
                .purchasePrice(new BigDecimal("240000.00"))
                .purchaseDate(LocalDate.of(2026, 10, 3))
                .expirationDate(LocalDate.of(2028, 4, 3))
                .dailyUsage(new BigDecimal("5.00"))
                .build();
        productRepository.save(shampoo);
        entityManager.flush();

        Optional<Product> foundById = productRepository.findById(saved1.getId());
        assertThat(foundById).isPresent();
        assertThat(foundById.get().getName()).isEqualTo("SPF 50+ Daily Sunscreen");

        List<Product> skincareList = productRepository.findByCategoryIgnoreCase("Skincare");
        assertThat(skincareList).hasSize(1);
        assertThat(skincareList.get(0).getCategory()).isEqualTo("Skincare");

        List<Product> haircareList = productRepository.findByCategoryIgnoreCase("Haircare");
        assertThat(haircareList).hasSize(1);
        assertThat(haircareList.get(0).getName()).isEqualTo("Clarifying Shampoo");

        List<Product> searchByName = productRepository
                .findByNameContainingIgnoreCaseOrBrandContainingIgnoreCase("sunscreen", "sunscreen");
        assertThat(searchByName).hasSize(1);

        List<Product> searchByBrand = productRepository
                .findByNameContainingIgnoreCaseOrBrandContainingIgnoreCase("olaplex", "olaplex");
        assertThat(searchByBrand).hasSize(1);
    }

    @Test
    @DisplayName("Test 3: Updating an existing product")
    void shouldUpdateProduct() {
        Product saved = productRepository.save(sampleProduct);
        entityManager.flush();

        UUID productId = saved.getId();

        saved.setQuantity(new BigDecimal("15.50"));
        saved.setPurchasePrice(new BigDecimal("380000.00"));
        saved.setNotes("Updated formula instructions");
        Product updated = productRepository.save(saved);
        entityManager.flush();
        entityManager.clear();

        Optional<Product> reloaded = productRepository.findById(productId);
        assertThat(reloaded).isPresent();
        assertThat(reloaded.get().getQuantity()).isEqualByComparingTo("15.50");
        assertThat(reloaded.get().getPurchasePrice()).isEqualByComparingTo("380000.00");
        assertThat(reloaded.get().getNotes()).isEqualTo("Updated formula instructions");
    }

    @Test
    @DisplayName("Test 4: Deleting a product")
    void shouldDeleteProduct() {
        Product saved = productRepository.save(sampleProduct);
        entityManager.flush();

        UUID productId = saved.getId();
        assertThat(productRepository.existsById(productId)).isTrue();

        productRepository.deleteById(productId);
        entityManager.flush();

        assertThat(productRepository.existsById(productId)).isFalse();
        assertThat(productRepository.findById(productId)).isEmpty();
    }

    @Test
    @DisplayName("Test 5: Persistence after clearing entity manager (simulating application restart)")
    void shouldPersistAfterPersistenceContextClear() {
        Product saved = productRepository.save(sampleProduct);
        entityManager.flush();
        UUID productId = saved.getId();

        entityManager.clear();

        Product freshLoaded = productRepository.findById(productId).orElseThrow();
        assertThat(freshLoaded.getId()).isEqualTo(productId);
        assertThat(freshLoaded.getName()).isEqualTo("SPF 50+ Daily Sunscreen");
        assertThat(freshLoaded.getDailyUsage()).isEqualByComparingTo("2.50");
        assertThat(freshLoaded.getExpirationDate()).isEqualTo(LocalDate.of(2027, 10, 5));
    }

    @Test
    @DisplayName("Test 6: Database validation constraint enforcement")
    void shouldFailWhenConstraintsAreViolated() {

        Product invalidProduct = Product.builder()
                .name("Invalid Product")
                .brand("Brand")
                .category("Skincare")
                .quantity(new BigDecimal("-10.00"))
                .unit("ml")
                .purchasePrice(new BigDecimal("10000.00"))
                .purchaseDate(LocalDate.now())
                .expirationDate(LocalDate.now().plusDays(30))
                .dailyUsage(new BigDecimal("1.00"))
                .build();

        assertThrows(ConstraintViolationException.class, () -> {
            productRepository.save(invalidProduct);
            entityManager.flush();
        });
    }

    @Test
    @DisplayName("Test 7: Persisting product with optional fields (no brand, no expiration date)")
    void shouldCreateProductWithOptionalFields() {
        Product minimalProduct = Product.builder()
                .name("Store-brand Rice")
                .category("Other")
                .quantity(new BigDecimal("5.00"))
                .unit("kg")
                .purchasePrice(new BigDecimal("75000.00"))
                .purchaseDate(LocalDate.now())
                .dailyUsage(BigDecimal.ZERO)
                .packsBought(2)
                .build();

        Product saved = productRepository.save(minimalProduct);
        entityManager.flush();
        entityManager.clear();

        Product reloaded = productRepository.findById(saved.getId()).orElseThrow();
        assertThat(reloaded.getBrand()).isNull();
        assertThat(reloaded.getExpirationDate()).isNull();
        assertThat(reloaded.getPacksBought()).isEqualTo(2);
    }
}
