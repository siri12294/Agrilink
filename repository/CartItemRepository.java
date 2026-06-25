package com.agrilink.repository;

import com.agrilink.entity.CartItem;
import com.agrilink.entity.User;
import com.agrilink.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {
    List<CartItem> findByCustomer(User customer);
    Optional<CartItem> findByCustomerAndProduct(User customer, Product product);
    void deleteByCustomer(User customer);
}
