package com.agrilink.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "orders")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String orderNumber;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id")
    @JsonIgnoreProperties({"password","active","createdAt"})
    private User customer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "farmer_id")
    @JsonIgnoreProperties({"password","active","createdAt"})
    private User farmer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "transporter_id")
    @JsonIgnoreProperties({"password","active","createdAt"})
    private User transporter;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @JsonIgnoreProperties({"order"})
    private List<OrderItem> orderItems;

    @Column(nullable = false)
    private Double totalAmount;

    private Double transportCharge;
    private Double farmerAmount;

    @Enumerated(EnumType.STRING)
    private OrderStatus status;

    private String deliveryAddress;
    private Double deliveryLat;
    private Double deliveryLng;
    private String deliveryPhone;
    private String paymentMethod;
    private String notes;

    // Razorpay payment tracking
    private String razorpayOrderId;       // created by backend before payment
    private String razorpayPaymentId;     // filled after successful payment
    private String paymentStatus;         // PENDING | PAID | FAILED | COD

    private LocalDateTime placedAt;
    private LocalDateTime acceptedAt;
    private LocalDateTime deliveredAt;

    @PrePersist
    public void prePersist() {
        placedAt = LocalDateTime.now();
        status = OrderStatus.PENDING;
        orderNumber = "ORD-" + System.currentTimeMillis();
    }

    public enum OrderStatus {
        PENDING, CONFIRMED, ASSIGNED_TRANSPORTER, IN_TRANSIT, DELIVERED, CANCELLED
    }
}
