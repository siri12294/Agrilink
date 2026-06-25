package com.agrilink.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "products")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private Double price;

    @Column(nullable = false)
    private Integer quantity;

    private String unit;
    private String category;
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    private ProductStatus status;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "farmer_id", nullable = false)
    @JsonIgnoreProperties({"password","active","createdAt","profileImage"})
    private User farmer;

    private LocalDateTime harvestDate;
    private String location;

    // ── Pre-order fields ──
    private boolean preOrderEnabled;
    private LocalDateTime preOrderDeadline;  // last date customers can pre-order
    private Integer preOrderMaxQuantity;     // max total quantity accepting pre-orders

    @Column(nullable = false)
    private LocalDateTime createdAt;

    // ── Offer fields ──
    private String offerName;
    private Double offerDiscountPercent;   // e.g. 20 means 20% off
    private LocalDateTime offerStartDate;
    private LocalDateTime offerEndDate;
    private boolean offerActive;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    @JsonIgnoreProperties({"product","customer"})
    private List<Review> reviews;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        status = ProductStatus.AVAILABLE;
    }

    // Convenience: effective price after offer
    public Double getEffectivePrice() {
        if (isCurrentlyOnOffer()) {
            return Math.round(price * (1 - offerDiscountPercent / 100.0) * 100.0) / 100.0;
        }
        return price;
    }

    public boolean isCurrentlyOnOffer() {
        if (!offerActive || offerDiscountPercent == null || offerDiscountPercent <= 0) return false;
        LocalDateTime now = LocalDateTime.now();
        if (offerStartDate != null && now.isBefore(offerStartDate)) return false;
        if (offerEndDate != null && now.isAfter(offerEndDate)) return false;
        return true;
    }

    public enum ProductStatus {
        AVAILABLE, OUT_OF_STOCK, DELETED
    }
}
