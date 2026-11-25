package com.consumely.backend.service;

import com.consumely.backend.dto.request.CreateProductRequest;
import com.consumely.backend.dto.request.UpdateProductRequest;
import com.consumely.backend.dto.response.ProductResponse;

import java.util.List;
import java.util.UUID;

public interface ProductService {

    List<ProductResponse> getAllProducts(String search, String category);

    ProductResponse getProductById(UUID id);

    ProductResponse createProduct(CreateProductRequest request);

    ProductResponse updateProduct(UUID id, UpdateProductRequest request);

    void deleteProduct(UUID id);
}
