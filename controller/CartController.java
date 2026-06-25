package com.agrilink.controller;
import com.agrilink.dto.ApiResponse;
import com.agrilink.entity.User;
import com.agrilink.repository.UserRepository;
import com.agrilink.service.CartService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {
    private final CartService cartService;
    private final UserRepository userRepo;

    private User getUser(Authentication auth) { return userRepo.findByEmail(auth.getName()).orElseThrow(); }

    @GetMapping
    public ResponseEntity<?> getCart(Authentication auth) {
        try { return ResponseEntity.ok(ApiResponse.ok("ok",cartService.getCart(getUser(auth).getId()))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @PostMapping("/add")
    public ResponseEntity<?> add(Authentication auth, @RequestBody Map<String,Object> body) {
        try {
            Long productId = Long.valueOf(body.get("productId").toString());
            int qty = Integer.parseInt(body.get("quantity").toString());
            return ResponseEntity.ok(ApiResponse.ok("Added to cart",cartService.addToCart(getUser(auth).getId(),productId,qty)));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(Authentication auth, @PathVariable Long id, @RequestBody Map<String,Object> body) {
        try {
            int qty = Integer.parseInt(body.get("quantity").toString());
            return ResponseEntity.ok(ApiResponse.ok("Updated",cartService.updateQuantity(id,getUser(auth).getId(),qty)));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> remove(Authentication auth, @PathVariable Long id) {
        try { cartService.removeFromCart(id,getUser(auth).getId()); return ResponseEntity.ok(ApiResponse.ok("Removed",null)); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }
}
