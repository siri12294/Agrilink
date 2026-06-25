package com.agrilink.service;

import com.agrilink.dto.PreOrderRequest;
import com.agrilink.entity.*;
import com.agrilink.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;

@Service
@RequiredArgsConstructor
public class PreOrderService {

    private final PreOrderRepository preOrderRepo;
    private final UserRepository userRepo;
    private final ProductRepository productRepo;
    private final NotificationRepository notifRepo;

    @Transactional
    public PreOrder placePreOrder(Long customerId, PreOrderRequest req) {
        User customer = userRepo.findById(customerId).orElseThrow();
        Product product = productRepo.findById(req.getProductId()).orElseThrow();

        if (!product.isPreOrderEnabled())
            throw new RuntimeException("Pre-orders are not enabled for this product.");

        if (product.getPreOrderDeadline() != null && LocalDateTime.now().isAfter(product.getPreOrderDeadline()))
            throw new RuntimeException("Pre-order deadline has passed for this product.");

        if (preOrderRepo.existsActivePreOrderByCustomerAndProduct(customerId, req.getProductId()))
            throw new RuntimeException("You already have an active pre-order for this product.");

        Integer booked = preOrderRepo.sumActiveQuantityByProduct(product.getId());
        if (product.getPreOrderMaxQuantity() != null && (booked + req.getQuantity()) > product.getPreOrderMaxQuantity())
            throw new RuntimeException("Not enough pre-order quantity available. Only " +
                (product.getPreOrderMaxQuantity() - booked) + " " + product.getUnit() + " left.");

        double effectivePrice = product.isCurrentlyOnOffer() ? product.getEffectivePrice() : product.getPrice();
        double total = effectivePrice * req.getQuantity();

        PreOrder preOrder = PreOrder.builder()
                .customer(customer)
                .product(product)
                .farmer(product.getFarmer())
                .quantity(req.getQuantity())
                .pricePerUnit(effectivePrice)
                .totalAmount(Math.round(total * 100.0) / 100.0)
                .deliveryAddress(req.getDeliveryAddress())
                .deliveryPhone(req.getDeliveryPhone())
                .notes(req.getNotes())
                .build();

        preOrder = preOrderRepo.save(preOrder);

        // Notify farmer
        String farmerMsg = "🌱 New Pre-Order #" + preOrder.getPreOrderNumber() + "\n" +
                "👤 Customer: " + customer.getName() + "\n" +
                "📞 Phone: " + customer.getPhone() + "\n" +
                "🛒 Product: " + product.getName() + " × " + req.getQuantity() + " " + product.getUnit() + "\n" +
                "💰 Total value: ₹" + preOrder.getTotalAmount() + "\n" +
                "🗓️ Harvest: " + (product.getHarvestDate() != null ? product.getHarvestDate().toLocalDate() : "TBD");
        sendNotification(product.getFarmer(), "🌱 New Pre-Order Received!", farmerMsg, "PREORDER");

        // Notify customer
        String customerMsg = "✅ Your pre-order #" + preOrder.getPreOrderNumber() + " for " +
                product.getName() + " × " + req.getQuantity() + " " + product.getUnit() +
                " has been placed.\n💰 Estimated total: ₹" + preOrder.getTotalAmount() +
                "\n🗓️ Expected harvest: " + (product.getHarvestDate() != null ? product.getHarvestDate().toLocalDate() : "TBD") +
                "\nThe farmer will confirm your booking soon.";
        sendNotification(customer, "🌱 Pre-Order Placed!", customerMsg, "PREORDER");

        return preOrder;
    }

    public List<PreOrder> getPreOrdersByCustomer(Long customerId) {
        User customer = userRepo.findById(customerId).orElseThrow();
        return preOrderRepo.findByCustomerOrderByPlacedAtDesc(customer);
    }

    public List<PreOrder> getPreOrdersByFarmer(Long farmerId) {
        User farmer = userRepo.findById(farmerId).orElseThrow();
        return preOrderRepo.findByFarmerOrderByPlacedAtDesc(farmer);
    }

    public Map<String, Object> getProductPreOrderStats(Long productId) {
        Product product = productRepo.findById(productId).orElseThrow();
        Integer booked = preOrderRepo.sumActiveQuantityByProduct(productId);
        List<PreOrder> preOrders = preOrderRepo.findByProductIdOrderByPlacedAtDesc(productId);
        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("productId", productId);
        stats.put("productName", product.getName());
        stats.put("maxQuantity", product.getPreOrderMaxQuantity());
        stats.put("bookedQuantity", booked);
        stats.put("remainingQuantity", product.getPreOrderMaxQuantity() != null ? product.getPreOrderMaxQuantity() - booked : null);
        stats.put("preOrders", preOrders);
        return stats;
    }

    @Transactional
    public PreOrder updatePreOrderStatus(Long preOrderId, String status, Long userId) {
        PreOrder preOrder = preOrderRepo.findById(preOrderId).orElseThrow();
        PreOrder.PreOrderStatus newStatus = PreOrder.PreOrderStatus.valueOf(status);

        if (newStatus == PreOrder.PreOrderStatus.CONFIRMED) {
            preOrder.setConfirmedAt(LocalDateTime.now());
            preOrder.setStatus(newStatus);
            String msg = "✅ Your pre-order #" + preOrder.getPreOrderNumber() + " for " +
                    preOrder.getProduct().getName() + " has been CONFIRMED by " +
                    preOrder.getFarmer().getName() + "!\n" +
                    "🗓️ Harvest: " + (preOrder.getProduct().getHarvestDate() != null ? preOrder.getProduct().getHarvestDate().toLocalDate() : "TBD") +
                    "\nWe'll notify you when your produce is ready for delivery.";
            sendNotification(preOrder.getCustomer(), "✅ Pre-Order Confirmed!", msg, "PREORDER");
        } else if (newStatus == PreOrder.PreOrderStatus.CANCELLED) {
            preOrder.setCancelledAt(LocalDateTime.now());
            preOrder.setStatus(newStatus);
            // Notify the other party
            User actor = userRepo.findById(userId).orElseThrow();
            if (actor.getRole() == User.Role.FARMER) {
                sendNotification(preOrder.getCustomer(),
                        "❌ Pre-Order Cancelled",
                        "Your pre-order #" + preOrder.getPreOrderNumber() + " for " +
                        preOrder.getProduct().getName() + " has been cancelled by the farmer.",
                        "PREORDER");
            } else {
                sendNotification(preOrder.getFarmer(),
                        "❌ Pre-Order Cancelled",
                        "Pre-order #" + preOrder.getPreOrderNumber() + " (" +
                        preOrder.getProduct().getName() + " × " + preOrder.getQuantity() + ") has been cancelled by the customer.",
                        "PREORDER");
            }
        } else if (newStatus == PreOrder.PreOrderStatus.CONVERTED) {
            preOrder.setStatus(newStatus);
            sendNotification(preOrder.getCustomer(),
                    "🎉 Harvest Ready! Your Pre-Order is Being Fulfilled",
                    "Great news! Your pre-order #" + preOrder.getPreOrderNumber() + " for " +
                    preOrder.getProduct().getName() + " has been harvested and converted to a delivery order. " +
                    "A transporter will be assigned shortly!",
                    "PREORDER");
        }
        return preOrderRepo.save(preOrder);
    }

    @Transactional
    public PreOrder cancelPreOrder(Long preOrderId, Long customerId) {
        PreOrder preOrder = preOrderRepo.findById(preOrderId).orElseThrow();
        if (!preOrder.getCustomer().getId().equals(customerId))
            throw new RuntimeException("Not authorized");
        if (preOrder.getStatus() == PreOrder.PreOrderStatus.CONVERTED)
            throw new RuntimeException("Cannot cancel a pre-order that has already been fulfilled.");
        preOrder.setStatus(PreOrder.PreOrderStatus.CANCELLED);
        preOrder.setCancelledAt(LocalDateTime.now());
        preOrderRepo.save(preOrder);
        sendNotification(preOrder.getFarmer(), "❌ Pre-Order Cancelled",
                "Pre-order #" + preOrder.getPreOrderNumber() + " for " +
                preOrder.getProduct().getName() + " × " + preOrder.getQuantity() +
                " has been cancelled by the customer.", "PREORDER");
        return preOrder;
    }

    private void sendNotification(User user, String title, String msg, String type) {
        if (user == null) return;
        Notification n = Notification.builder().user(user).title(title).message(msg).type(type).build();
        notifRepo.save(n);
    }
}
