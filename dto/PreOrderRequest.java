package com.agrilink.dto;
import lombok.Data;

@Data
public class PreOrderRequest {
    private Long productId;
    private Integer quantity;
    private String deliveryAddress;
    private String deliveryPhone;
    private String notes;
}
