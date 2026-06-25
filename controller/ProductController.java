package com.agrilink.controller;
import com.agrilink.dto.*;
import com.agrilink.entity.User;
import com.agrilink.repository.UserRepository;
import com.agrilink.service.ProductService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import com.fasterxml.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {
    private final ProductService productService;
    private final UserRepository userRepo;
    private final ObjectMapper objectMapper;

    @GetMapping
    public ResponseEntity<?> getAll(@RequestParam(required=false) String search) {
        try {
            if(search!=null&&!search.isEmpty())
                return ResponseEntity.ok(ApiResponse.ok("ok",productService.searchProducts(search)));
            return ResponseEntity.ok(ApiResponse.ok("ok",productService.getAllProducts()));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getOne(@PathVariable Long id) {
        try { return ResponseEntity.ok(ApiResponse.ok("ok",productService.getProduct(id))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<?> getByFarmer(@PathVariable Long farmerId) {
        try { return ResponseEntity.ok(ApiResponse.ok("ok",productService.getProductsByFarmer(farmerId))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/categories")
    public ResponseEntity<?> getCategories() {
        return ResponseEntity.ok(ApiResponse.ok("ok",productService.getCategories()));
    }

    @PostMapping(consumes={"multipart/form-data"})
    public ResponseEntity<?> create(Authentication auth,
            @RequestPart("product") String productJson,
            @RequestPart(value="image",required=false) MultipartFile image) {
        try {
            ProductRequest req = objectMapper.readValue(productJson, ProductRequest.class);
            User user = userRepo.findByEmail(auth.getName()).orElseThrow();
            return ResponseEntity.ok(ApiResponse.ok("Product created",
                    productService.createProduct(user.getId(),req,image)));
        } catch(Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    @PutMapping(value="/{id}",consumes={"multipart/form-data"})
    public ResponseEntity<?> update(Authentication auth, @PathVariable Long id,
            @RequestPart("product") String productJson,
            @RequestPart(value="image",required=false) MultipartFile image) {
        try {
            ProductRequest req = objectMapper.readValue(productJson, ProductRequest.class);
            User user = userRepo.findByEmail(auth.getName()).orElseThrow();
            return ResponseEntity.ok(ApiResponse.ok("Product updated",
                    productService.updateProduct(id,user.getId(),req,image)));
        } catch(Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(Authentication auth, @PathVariable Long id) {
        try {
            User user = userRepo.findByEmail(auth.getName()).orElseThrow();
            productService.deleteProduct(id,user.getId());
            return ResponseEntity.ok(ApiResponse.ok("Product deleted",null));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @PostMapping("/reviews")
    public ResponseEntity<?> addReview(Authentication auth, @RequestBody ReviewRequest req) {
        try {
            User user = userRepo.findByEmail(auth.getName()).orElseThrow();
            return ResponseEntity.ok(ApiResponse.ok("Review added",productService.addReview(user.getId(),req)));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/{id}/reviews")
    public ResponseEntity<?> getReviews(@PathVariable Long id) {
        try { return ResponseEntity.ok(ApiResponse.ok("ok",productService.getReviews(id))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/{id}/can-review")
    public ResponseEntity<?> canReview(Authentication auth, @PathVariable Long id) {
        try {
            if (auth == null) return ResponseEntity.ok(ApiResponse.ok("ok", false));
            User user = userRepo.findByEmail(auth.getName()).orElseThrow();
            return ResponseEntity.ok(ApiResponse.ok("ok", productService.canReview(user.getId(), id)));
        } catch(Exception e) { return ResponseEntity.ok(ApiResponse.ok("ok", false)); }
    }

}