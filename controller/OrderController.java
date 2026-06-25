package com.agrilink.controller;
import com.agrilink.dto.*;
import com.agrilink.entity.User;
import com.agrilink.repository.UserRepository;
import com.agrilink.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;
    private final UserRepository userRepo;

    private User getUser(Authentication auth) { return userRepo.findByEmail(auth.getName()).orElseThrow(); }

    @PostMapping
    public ResponseEntity<?> place(Authentication auth, @RequestBody OrderRequest req) {
        try { return ResponseEntity.ok(ApiResponse.ok("Order placed",orderService.placeOrder(getUser(auth).getId(),req))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/my")
    public ResponseEntity<?> myOrders(Authentication auth) {
        try {
            User user = getUser(auth);
            if(user.getRole()==User.Role.FARMER) return ResponseEntity.ok(ApiResponse.ok("ok",orderService.getOrdersByFarmer(user.getId())));
            if(user.getRole()==User.Role.TRANSPORTER) return ResponseEntity.ok(ApiResponse.ok("ok",orderService.getOrdersByTransporter(user.getId())));
            return ResponseEntity.ok(ApiResponse.ok("ok",orderService.getOrdersByCustomer(user.getId())));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/available")
    public ResponseEntity<?> available(Authentication auth) {
        try {
            User user = getUser(auth);
            return ResponseEntity.ok(ApiResponse.ok("ok",orderService.getAvailableOrdersForTransporter(user.getId())));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getOrder(@PathVariable Long id) {
        try { return ResponseEntity.ok(ApiResponse.ok("ok",orderService.getOrder(id))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(Authentication auth, @PathVariable Long id, @RequestBody Map<String,String> body) {
        try {
            User user = getUser(auth);
            return ResponseEntity.ok(ApiResponse.ok("Updated",orderService.updateOrderStatus(id,body.get("status"),user.getId())));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @PutMapping("/{id}/cancel")
    public ResponseEntity<?> cancel(Authentication auth, @PathVariable Long id) {
        try {
            User user = getUser(auth);
            return ResponseEntity.ok(ApiResponse.ok("Order cancelled", orderService.cancelOrder(id, user.getId())));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

}