package com.consumely.backend.repository;

import com.consumely.backend.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductRepository extends JpaRepository<Product, UUID> {

    List<Product> findAllByOrderByCreatedAtDesc();

    List<Product> findByCategoryIgnoreCase(String category);

    List<Product> findByNameContainingIgnoreCaseOrBrandContainingIgnoreCase(String name, String brand);

    List<Product> findAllByUserIdOrderByCreatedAtDesc(UUID userId);

    List<Product> findByUserIdAndCategoryIgnoreCase(UUID userId, String category);

    Optional<Product> findByIdAndUserId(UUID id, UUID userId);

    @Query("SELECT p FROM Product p WHERE p.user.id = :userId AND " +
           "(LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "COALESCE(LOWER(p.brand), '') LIKE LOWER(CONCAT('%', :search, '%'))) ORDER BY p.createdAt DESC")
    List<Product> searchByNameOrBrandAndUserId(@Param("search") String search, @Param("userId") UUID userId);

    @Query("SELECT p FROM Product p WHERE p.user.id = :userId AND " +
           "LOWER(p.category) = LOWER(:category) AND " +
           "(LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "COALESCE(LOWER(p.brand), '') LIKE LOWER(CONCAT('%', :search, '%'))) ORDER BY p.createdAt DESC")
    List<Product> searchByNameOrBrandAndCategoryAndUserId(
            @Param("search") String search,
            @Param("category") String category,
            @Param("userId") UUID userId
    );

    @Query("SELECT p FROM Product p WHERE " +
           "LOWER(p.category) = LOWER(:category) AND " +
           "(LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "COALESCE(LOWER(p.brand), '') LIKE LOWER(CONCAT('%', :search, '%'))) ORDER BY p.createdAt DESC")
    List<Product> searchByNameOrBrandAndCategory(
            @Param("search") String search,
            @Param("category") String category
    );
}
