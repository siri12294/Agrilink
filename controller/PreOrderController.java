package com.agrilink.controller;

import com.agrilink.dto.ApiResponse;
import com.agrilink.dto.PreOrderRequest;
import com.agrilink.entity.User;
import com.agrilink.repository.UserRepository;
import com.agrilink.service.PreOrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/preorders")
@RequiredArgsConstructor
public class PreOrderController {

    private final PreOrderService preOrderService;
    private final UserRepository userRepo;

    private User getUser(Authentication auth) {
        return userRepo.findByEmail(auth.getName()).orElseThrow();
    }

    // Customer: place a pre-order
    @PostMapping
    public ResponseEntity<?> place(Authentication auth, @RequestBody PreOrderRequest req) {
        try {
            return ResponseEntity.ok(ApiResponse.ok("Pre-order placed!",
                    preOrderService.placePreOrder(getUser(auth).getId(), req)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    // Customer: get my pre-orders
    @GetMapping("/my")
    public ResponseEntity<?> myPreOrders(Authentication auth) {
        try {
            User user = getUser(auth);
            if (user.getRole() == User.Role.FARMER)
                return ResponseEntity.ok(ApiResponse.ok("ok", preOrderService.getPreOrdersByFarmer(user.getId())));
            return ResponseEntity.ok(ApiResponse.ok("ok", preOrderService.getPreOrdersByCustomer(user.getId())));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    // Customer: cancel a pre-order
    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancel(Authentication auth, @PathVariable Long id) {
        try {
            return ResponseEntity.ok(ApiResponse.ok("Cancelled",
                    preOrderService.cancelPreOrder(id, getUser(auth).getId())));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    // Farmer: update pre-order status (CONFIRMED, CANCELLED, CONVERTED)
    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(Authentication auth, @PathVariable Long id,
                                           @RequestBody Map<String, String> body) {
        try {
            return ResponseEntity.ok(ApiResponse.ok("Updated",
                    preOrderService.updatePreOrderStatus(id, body.get("status"), getUser(auth).getId())));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    // Farmer: get stats + bookings for a product
    @GetMapping("/product/{productId}/stats")
    public ResponseEntity<?> productStats(Authentication auth, @PathVariable Long productId) {
        try {
            return ResponseEntity.ok(ApiResponse.ok("ok",
                    preOrderService.getProductPreOrderStats(productId)));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }
}
