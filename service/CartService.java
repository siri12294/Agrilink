package com.agrilink.service;
import com.agrilink.entity.*;
import com.agrilink.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
@Service
@RequiredArgsConstructor
public class CartService {
    private final CartItemRepository cartRepo;
    private final UserRepository userRepo;
    private final ProductRepository productRepo;

    public CartItem addToCart(Long customerId, Long productId, int qty) {
        User customer = userRepo.findById(customerId).orElseThrow();
        Product product = productRepo.findById(productId).orElseThrow();
        Optional<CartItem> existing = cartRepo.findByCustomerAndProduct(customer,product);
        if(existing.isPresent()) {
            CartItem item = existing.get();
            item.setQuantity(item.getQuantity()+qty);
            return cartRepo.save(item);
        }
        CartItem item = CartItem.builder().customer(customer).product(product).quantity(qty).build();
        return cartRepo.save(item);
    }

    public List<CartItem> getCart(Long customerId) {
        User customer = userRepo.findById(customerId).orElseThrow();
        return cartRepo.findByCustomer(customer);
    }

    public void removeFromCart(Long cartItemId, Long customerId) {
        CartItem item = cartRepo.findById(cartItemId).orElseThrow();
        if(!item.getCustomer().getId().equals(customerId)) throw new RuntimeException("Not authorized");
        cartRepo.delete(item);
    }

    public CartItem updateQuantity(Long cartItemId, Long customerId, int qty) {
        CartItem item = cartRepo.findById(cartItemId).orElseThrow();
        if(!item.getCustomer().getId().equals(customerId)) throw new RuntimeException("Not authorized");
        if(qty<=0) { cartRepo.delete(item); return null; }
        item.setQuantity(qty);
        return cartRepo.save(item);
    }

    @Transactional
    public void clearCart(Long customerId) {
        User customer = userRepo.findById(customerId).orElseThrow();
        cartRepo.deleteByCustomer(customer);
    }
}
