package com.agrilink.dto;
import lombok.Data;
import java.time.LocalDateTime;

@Data
public class ProductRequest {
    private String name;
    private String description;
    private Double price;
    private Integer quantity;
    private String unit;
    private String category;
    private String location;
    private LocalDateTime harvestDate;
    // Pre-order fields
    private boolean preOrderEnabled;
    private LocalDateTime preOrderDeadline;
    private Integer preOrderMaxQuantity;
    // Offer fields
    private String offerName;
    private Double offerDiscountPercent;
    private LocalDateTime offerStartDate;
    private LocalDateTime offerEndDate;
    private boolean offerActive;
}
