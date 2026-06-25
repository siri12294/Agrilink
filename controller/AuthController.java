package com.agrilink.controller;
import com.agrilink.dto.*;
import com.agrilink.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        try { return ResponseEntity.ok(ApiResponse.ok("Registered successfully", authService.register(req))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest req) {
        try { return ResponseEntity.ok(ApiResponse.ok("Login successful", authService.login(req))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err("Invalid email or password")); }
    }
}
