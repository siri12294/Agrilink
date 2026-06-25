package com.agrilink.repository;

import com.agrilink.entity.PreOrder;
import com.agrilink.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PreOrderRepository extends JpaRepository<PreOrder, Long> {
    List<PreOrder> findByCustomerOrderByPlacedAtDesc(User customer);
    List<PreOrder> findByFarmerOrderByPlacedAtDesc(User farmer);
    List<PreOrder> findByProductIdOrderByPlacedAtDesc(Long productId);

    @Query("SELECT COALESCE(SUM(p.quantity), 0) FROM PreOrder p WHERE p.product.id = :productId AND p.status IN ('PENDING','CONFIRMED')")
    Integer sumActiveQuantityByProduct(@Param("productId") Long productId);

    @Query("SELECT COUNT(p) > 0 FROM PreOrder p WHERE p.customer.id = :customerId AND p.product.id = :productId AND p.status IN ('PENDING','CONFIRMED')")
    boolean existsActivePreOrderByCustomerAndProduct(@Param("customerId") Long customerId, @Param("productId") Long productId);
}
