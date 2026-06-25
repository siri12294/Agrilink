package com.agrilink.service;

import com.agrilink.entity.Product;
import com.agrilink.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Runs every minute and automatically:
 *  1. Disables pre-ordering for products whose preOrderDeadline has passed.
 *  2. Deactivates offers whose offerEndDate has passed.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ExpirySchedulerService {

    private final ProductRepository productRepo;

    // Run every 60 seconds
    @Scheduled(fixedRate = 60_000)
    @Transactional
    public void closeExpiredPreOrdersAndOffers() {
        LocalDateTime now = LocalDateTime.now();

        // ── 1. Close expired pre-orders ──────────────────────────────────────
        List<Product> expiredPreOrders = productRepo.findExpiredPreOrders(now);
        if (!expiredPreOrders.isEmpty()) {
            expiredPreOrders.forEach(p -> p.setPreOrderEnabled(false));
            productRepo.saveAll(expiredPreOrders);
            log.info("Auto-closed pre-orders for {} product(s) with passed deadline.", expiredPreOrders.size());
        }

        // ── 2. Close expired offers ───────────────────────────────────────────
        List<Product> expiredOffers = productRepo.findExpiredOffers(now);
        if (!expiredOffers.isEmpty()) {
            expiredOffers.forEach(p -> p.setOfferActive(false));
            productRepo.saveAll(expiredOffers);
            log.info("Auto-closed offers for {} product(s) with passed offer end date.", expiredOffers.size());
        }
    }
}
