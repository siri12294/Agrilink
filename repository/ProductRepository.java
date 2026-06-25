package com.agrilink.repository;

import com.agrilink.entity.Product;
import com.agrilink.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Long> {
    List<Product> findByFarmerAndStatusNot(User farmer, Product.ProductStatus status);
    List<Product> findByStatusNot(Product.ProductStatus status);

    @Query("SELECT p FROM Product p WHERE p.status = 'AVAILABLE' AND " +
           "(LOWER(p.name) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           "LOWER(p.category) LIKE LOWER(CONCAT('%',:q,'%')) OR " +
           "LOWER(p.description) LIKE LOWER(CONCAT('%',:q,'%')))")
    List<Product> searchProducts(@Param("q") String query);

    List<Product> findByStatusAndCategory(Product.ProductStatus status, String category);

    @Query("SELECT DISTINCT p.category FROM Product p WHERE p.status = 'AVAILABLE'")
    List<String> findAllCategories();

    @Query("SELECT p FROM Product p WHERE p.farmer.id = :farmerId AND p.status != 'DELETED'")
    List<Product> findByFarmerId(@Param("farmerId") Long farmerId);

    /** Products whose pre-order deadline has passed but preOrderEnabled is still true */
    @Query("SELECT p FROM Product p WHERE p.preOrderEnabled = true AND p.preOrderDeadline IS NOT NULL AND p.preOrderDeadline < :now")
    List<Product> findExpiredPreOrders(@Param("now") LocalDateTime now);

    /** Products whose offer end date has passed but offerActive is still true */
    @Query("SELECT p FROM Product p WHERE p.offerActive = true AND p.offerEndDate IS NOT NULL AND p.offerEndDate < :now")
    List<Product> findExpiredOffers(@Param("now") LocalDateTime now);
}
