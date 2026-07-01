package com.timevo.store.service;

import com.timevo.store.model.Product;
import com.timevo.store.repository.ProductRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.List;

@Service
public class ProductService {

    @Autowired
    private ProductRepository productRepository;

    public List<Product> getAllProducts(String keyword, String category, String brand, BigDecimal minPrice, BigDecimal maxPrice) {
        return productRepository.searchProducts(
                (keyword == null || keyword.trim().isEmpty()) ? null : keyword.trim(),
                (category == null || category.trim().isEmpty()) ? null : category.trim(),
                (brand == null || brand.trim().isEmpty()) ? null : brand.trim(),
                minPrice,
                maxPrice
        );
    }

    public Product getProductById(Long id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Product not found with id: " + id));
    }

    public List<String> getCategories() {
        return productRepository.findDistinctCategories();
    }

    public List<String> getBrands() {
        return productRepository.findDistinctBrands();
    }

    public Product saveProduct(Product product) {
        return productRepository.save(product);
    }

    public void deleteProduct(Long id) {
        if (!productRepository.existsById(id)) {
            throw new RuntimeException("Product not found with id: " + id);
        }
        productRepository.deleteById(id);
    }
}
