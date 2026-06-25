package com.agrilink.service;
import com.agrilink.entity.*;
import com.agrilink.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository notifRepo;
    private final UserRepository userRepo;

    public List<Notification> getNotifications(Long userId) {
        User user = userRepo.findById(userId).orElseThrow();
        return notifRepo.findByUserOrderByCreatedAtDesc(user);
    }

    public void markRead(Long notifId, Long userId) {
        Notification n = notifRepo.findById(notifId).orElseThrow();
        n.setRead(true);
        notifRepo.save(n);
    }

    public long getUnreadCount(Long userId) {
        User user = userRepo.findById(userId).orElseThrow();
        return notifRepo.countByUserAndReadFalse(user);
    }
}
