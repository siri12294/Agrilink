package com.agrilink.dto;
import lombok.Data;
import java.util.List;

@Data
public class OrderRequest {
    private String deliveryAddress;
    private Double deliveryLat;
    private Double deliveryLng;
    private String deliveryPhone;
    private String paymentMethod;
    private String notes;
    private List<OrderItemRequest> items;

    @Data
    public static class OrderItemRequest {
        private Long productId;
        private Integer quantity;
    }
}
