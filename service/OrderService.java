package com.agrilink.service;
import com.agrilink.dto.OrderRequest;
import com.agrilink.entity.*;
import com.agrilink.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orderRepo;
    private final UserRepository userRepo;
    private final ProductRepository productRepo;
    private final CartItemRepository cartRepo;
    private final NotificationRepository notifRepo;

    @Transactional
    public Order placeOrder(Long customerId, OrderRequest req) {
        User customer = userRepo.findById(customerId).orElseThrow();
        List<OrderItem> items = new ArrayList<>();
        double total = 0;
        User farmer = null;
        for (OrderRequest.OrderItemRequest ir : req.getItems()) {
            Product p = productRepo.findById(ir.getProductId()).orElseThrow();
            if (p.getQuantity() < ir.getQuantity())
                throw new RuntimeException("Insufficient stock for: " + p.getName());
            if (farmer == null) farmer = p.getFarmer();
            double sub = p.getPrice() * ir.getQuantity();
            total += sub;
            items.add(OrderItem.builder().product(p).quantity(ir.getQuantity()).price(p.getPrice()).subtotal(sub).build());
            p.setQuantity(p.getQuantity() - ir.getQuantity());
            if (p.getQuantity() == 0) p.setStatus(Product.ProductStatus.OUT_OF_STOCK);
            productRepo.save(p);
        }
        double transportCharge = Math.round(total * 0.1 * 100.0) / 100.0;
        double farmerAmount    = Math.round(total * 0.9 * 100.0) / 100.0;

        Order order = Order.builder()
                .customer(customer).farmer(farmer)
                .totalAmount(total).transportCharge(transportCharge).farmerAmount(farmerAmount)
                .deliveryAddress(req.getDeliveryAddress())
                .deliveryLat(req.getDeliveryLat())
                .deliveryLng(req.getDeliveryLng())
                .deliveryPhone(req.getDeliveryPhone())
                .paymentMethod(req.getPaymentMethod())
                .notes(req.getNotes())
                .status(Order.OrderStatus.PENDING).build();
        order = orderRepo.save(order);
        for (OrderItem item : items) item.setOrder(order);
        order.setOrderItems(items);
        orderRepo.save(order);

        // Clear cart
        cartRepo.deleteByCustomer(customer);

        // Rich notification to farmer with full customer details
        String itemList = buildItemList(items);
        String farmerMsg = "📦 New Order #" + order.getOrderNumber() + "\n" +
                "👤 Customer: " + customer.getName() + "\n" +
                "📞 Phone: " + customer.getPhone() + "\n" +
                "📍 Delivery: " + req.getDeliveryAddress() + "\n" +
                "💳 Payment: " + (req.getPaymentMethod() != null ? req.getPaymentMethod() : "COD") + "\n" +
                "🛒 Items: " + itemList + "\n" +
                "💰 Your earning: ₹" + farmerAmount;
        sendNotification(farmer, "🎉 New Order Received!", farmerMsg, "ORDER");
        return order;
    }

    public List<Order> getOrdersByCustomer(Long customerId) {
        User customer = userRepo.findById(customerId).orElseThrow();
        return orderRepo.findByCustomerOrderByPlacedAtDesc(customer);
    }

    public List<Order> getOrdersByFarmer(Long farmerId) {
        User farmer = userRepo.findById(farmerId).orElseThrow();
        return orderRepo.findByFarmerOrderByPlacedAtDesc(farmer);
    }

    public List<Order> getAvailableOrdersForTransporter(Long transporterId) {
        User transporter = userRepo.findById(transporterId).orElseThrow();
        String serviceArea = transporter.getServiceArea();
        List<Order> allAvailable = orderRepo.findAvailableOrdersForTransporter();
        if (serviceArea == null || serviceArea.trim().isEmpty()) {
            return allAvailable;
        }
        String normArea = serviceArea.trim().toLowerCase();
        return allAvailable.stream().filter(order -> {
            String farmLoc = order.getFarmer() != null ? order.getFarmer().getFarmLocation() : null;
            if (farmLoc == null || farmLoc.trim().isEmpty()) return false;
            return farmLoc.trim().toLowerCase().contains(normArea) || normArea.contains(farmLoc.trim().toLowerCase());
        }).collect(java.util.stream.Collectors.toList());
    }

    public List<Order> getOrdersByTransporter(Long transporterId) {
        User transporter = userRepo.findById(transporterId).orElseThrow();
        return orderRepo.findByTransporterOrderByPlacedAtDesc(transporter);
    }

    public Order updateOrderStatus(Long orderId, String status, Long userId) {
        Order order = orderRepo.findById(orderId).orElseThrow();
        Order.OrderStatus newStatus = Order.OrderStatus.valueOf(status);
        order.setStatus(newStatus);

        if (newStatus == Order.OrderStatus.CONFIRMED) {
            order.setAcceptedAt(LocalDateTime.now());
            // Notify customer
            sendNotification(order.getCustomer(),
                    "✅ Order Confirmed by Farmer",
                    "Your order #" + order.getOrderNumber() + " has been confirmed by " +
                    order.getFarmer().getName() + ". It will be picked up by a transporter soon.",
                    "ORDER");
            // Notify only transporters whose service area matches the farm location
            String farmLoc = order.getFarmer() != null ? order.getFarmer().getFarmLocation() : null;
            if (farmLoc != null && !farmLoc.trim().isEmpty()) {
                List<User> transporters = userRepo.findByRoleAndActive(User.Role.TRANSPORTER, true);
                String normFarmLoc = farmLoc.trim().toLowerCase();
                for (User t : transporters) {
                    String svcArea = t.getServiceArea();
                    if (svcArea == null || svcArea.trim().isEmpty()) continue;
                    String normSvc = svcArea.trim().toLowerCase();
                    if (normFarmLoc.contains(normSvc) || normSvc.contains(normFarmLoc)) {
                        String tMsg = "📦 New pickup available in your area (" + farmLoc + ")\n" +
                                "Order #" + order.getOrderNumber() + "\n" +
                                "🌾 Farm: " + order.getFarmer().getFarmName() + "\n" +
                                "💰 Transport fee: ₹" + order.getTransportCharge();
                        sendNotification(t, "🚚 New Delivery in Your Area!", tMsg, "ORDER");
                    }
                }
            }
        }

        if (newStatus == Order.OrderStatus.ASSIGNED_TRANSPORTER) {
            User transporter = userRepo.findById(userId).orElseThrow();
            order.setTransporter(transporter);
            // Rich notification to transporter with customer details
            String itemList = buildItemList(order.getOrderItems());
            String transporterMsg = "🚚 Delivery Assignment #" + order.getOrderNumber() + "\n" +
                    "👤 Customer: " + order.getCustomer().getName() + "\n" +
                    "📞 Phone: " + order.getCustomer().getPhone() + "\n" +
                    "📍 Deliver To: " + order.getDeliveryAddress() + "\n" +
                    "🛒 Items: " + itemList + "\n" +
                    "💳 Payment: " + (order.getPaymentMethod() != null ? order.getPaymentMethod() : "COD") + "\n" +
                    "💰 Transport fee: ₹" + order.getTransportCharge();
            sendNotification(transporter, "📦 New Delivery Assigned!", transporterMsg, "ORDER");
            // Notify customer
            sendNotification(order.getCustomer(),
                    "🚚 Transporter Assigned",
                    "Your order #" + order.getOrderNumber() + " has been picked up by " +
                    transporter.getName() + " (" + transporter.getVehicleType() + " · " +
                    transporter.getVehicleNumber() + "). Contact: " + transporter.getPhone(),
                    "ORDER");
        }

        if (newStatus == Order.OrderStatus.IN_TRANSIT) {
            sendNotification(order.getCustomer(),
                    "🛣️ Your Order Is On The Way!",
                    "Order #" + order.getOrderNumber() + " is now in transit. " +
                    "Transporter: " + (order.getTransporter() != null ? order.getTransporter().getName() : "N/A"),
                    "ORDER");
        }

        if (newStatus == Order.OrderStatus.DELIVERED) {
            order.setDeliveredAt(LocalDateTime.now());
            sendNotification(order.getCustomer(),
                    "🎉 Order Delivered!",
                    "Your order #" + order.getOrderNumber() + " has been delivered. " +
                    "Please review the products to help other customers!",
                    "ORDER");
            sendNotification(order.getFarmer(),
                    "💰 Payment Credited",
                    "₹" + order.getFarmerAmount() + " has been credited to your account for order #" + order.getOrderNumber(),
                    "PAYMENT");
            if (order.getTransporter() != null)
                sendNotification(order.getTransporter(),
                        "💰 Transport Fee Credited",
                        "₹" + order.getTransportCharge() + " transport fee credited for order #" + order.getOrderNumber(),
                        "PAYMENT");
        }
        return orderRepo.save(order);
    }

    private String buildItemList(List<OrderItem> items) {
        if (items == null || items.isEmpty()) return "N/A";
        StringBuilder sb = new StringBuilder();
        for (OrderItem item : items) {
            if (sb.length() > 0) sb.append(", ");
            sb.append(item.getProduct().getName()).append(" ×").append(item.getQuantity());
        }
        return sb.toString();
    }

    private void sendNotification(User user, String title, String msg, String type) {
        if (user == null) return;
        Notification n = Notification.builder().user(user).title(title).message(msg).type(type).build();
        notifRepo.save(n);
    }

    public Order getOrder(Long orderId) { return orderRepo.findById(orderId).orElseThrow(); }

    @Transactional
    public Order cancelOrder(Long orderId, Long customerId) {
        Order order = orderRepo.findById(orderId).orElseThrow();
        if (!order.getCustomer().getId().equals(customerId))
            throw new RuntimeException("Not authorized");
        if (order.getStatus() == Order.OrderStatus.DELIVERED)
            throw new RuntimeException("Cannot cancel a delivered order");
        if (order.getStatus() == Order.OrderStatus.IN_TRANSIT)
            throw new RuntimeException("Cannot cancel order that is already in transit");
        // Restore stock
        if (order.getOrderItems() != null) {
            for (OrderItem item : order.getOrderItems()) {
                Product p = item.getProduct();
                p.setQuantity(p.getQuantity() + item.getQuantity());
                p.setStatus(Product.ProductStatus.AVAILABLE);
                productRepo.save(p);
            }
        }
        order.setStatus(Order.OrderStatus.CANCELLED);
        orderRepo.save(order);
        sendNotification(order.getFarmer(), "❌ Order Cancelled",
            "Order #" + order.getOrderNumber() + " has been cancelled by the customer.", "ORDER");
        return order;
    }

}