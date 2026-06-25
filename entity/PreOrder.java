package com.agrilink.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "pre_orders")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PreOrder {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String preOrderNumber;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "customer_id", nullable = false)
    @JsonIgnoreProperties({"password","active","createdAt"})
    private User customer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "product_id", nullable = false)
    @JsonIgnoreProperties({"password","active","createdAt","reviews"})
    private Product product;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "farmer_id", nullable = false)
    @JsonIgnoreProperties({"password","active","createdAt"})
    private User farmer;

    @Column(nullable = false)
    private Integer quantity;

    @Column(nullable = false)
    private Double pricePerUnit;

    @Column(nullable = false)
    private Double totalAmount;

    private String deliveryAddress;
    private String deliveryPhone;
    private String notes;

    // Razorpay token payment (20% upfront to confirm booking)
    private Double tokenAmount;           // 20% of totalAmount paid upfront
    private String razorpayOrderId;       // created by backend for token payment
    private String razorpayPaymentId;     // filled after successful token payment
    private String tokenPaymentStatus;    // PENDING | PAID | WAIVED (COD bookings)

    @Enumerated(EnumType.STRING)
    private PreOrderStatus status;

    private LocalDateTime placedAt;
    private LocalDateTime confirmedAt;
    private LocalDateTime cancelledAt;

    @PrePersist
    public void prePersist() {
        placedAt = LocalDateTime.now();
        status = PreOrderStatus.PENDING;
        preOrderNumber = "PRE-" + System.currentTimeMillis();
    }

    public enum PreOrderStatus {
        PENDING,      // customer placed, waiting for farmer to confirm
        CONFIRMED,    // farmer confirmed — will fulfil on harvest
        CANCELLED,    // cancelled by customer or farmer
        CONVERTED     // harvest happened, converted to regular order
    }
}
