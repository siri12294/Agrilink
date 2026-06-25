package com.agrilink.controller;
import com.agrilink.dto.ApiResponse;
import com.agrilink.entity.User;
import com.agrilink.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserRepository userRepo;

    @GetMapping("/me")
    public ResponseEntity<?> me(Authentication auth) {
        try {
            User user = userRepo.findByEmail(auth.getName()).orElseThrow();
            return ResponseEntity.ok(ApiResponse.ok("ok", user));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }

    @GetMapping("/farmers")
    public ResponseEntity<?> farmers() {
        return ResponseEntity.ok(ApiResponse.ok("ok", userRepo.findByRoleAndActive(User.Role.FARMER, true)));
    }
}
