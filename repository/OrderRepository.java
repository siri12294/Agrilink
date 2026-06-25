package com.agrilink.repository;

import com.agrilink.entity.Order;
import com.agrilink.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByCustomerOrderByPlacedAtDesc(User customer);
    List<Order> findByFarmerOrderByPlacedAtDesc(User farmer);
    List<Order> findByTransporterOrderByPlacedAtDesc(User transporter);
    List<Order> findByStatusOrderByPlacedAtDesc(Order.OrderStatus status);

    @Query("SELECT o FROM Order o WHERE o.transporter IS NULL AND o.status = 'CONFIRMED' ORDER BY o.placedAt DESC")
    List<Order> findAvailableOrdersForTransporter();

    @Query("SELECT COUNT(o) FROM Order o WHERE o.farmer.id = :farmerId AND o.status = :status")
    Long countByFarmerAndStatus(@Param("farmerId") Long farmerId, @Param("status") Order.OrderStatus status);

    @Query("SELECT SUM(o.farmerAmount) FROM Order o WHERE o.farmer.id = :farmerId AND o.status = 'DELIVERED'")
    Double getTotalEarningsByFarmer(@Param("farmerId") Long farmerId);

    @Query("SELECT COUNT(o) > 0 FROM Order o JOIN o.orderItems oi WHERE o.customer.id = :customerId AND oi.product.id = :productId AND o.status = 'DELIVERED'")
    boolean hasDeliveredOrderWithProduct(@Param("customerId") Long customerId, @Param("productId") Long productId);

}