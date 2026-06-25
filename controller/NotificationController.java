package com.agrilink.controller;
import com.agrilink.dto.ApiResponse;
import com.agrilink.entity.User;
import com.agrilink.repository.UserRepository;
import com.agrilink.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {
    private final NotificationService notifService;
    private final UserRepository userRepo;
    private User getUser(Authentication auth) { return userRepo.findByEmail(auth.getName()).orElseThrow(); }
    @GetMapping
    public ResponseEntity<?> getAll(Authentication auth) {
        try { return ResponseEntity.ok(ApiResponse.ok("ok",notifService.getNotifications(getUser(auth).getId()))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }
    @PutMapping("/{id}/read")
    public ResponseEntity<?> markRead(Authentication auth, @PathVariable Long id) {
        try { notifService.markRead(id,getUser(auth).getId()); return ResponseEntity.ok(ApiResponse.ok("Marked read",null)); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }
    @GetMapping("/unread-count")
    public ResponseEntity<?> unreadCount(Authentication auth) {
        try { return ResponseEntity.ok(ApiResponse.ok("ok",notifService.getUnreadCount(getUser(auth).getId()))); }
        catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }
}
