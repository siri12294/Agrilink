package com.agrilink.dto;
import lombok.Data;
@Data
public class RegisterRequest {
    private String name;
    private String email;
    private String password;
    private String phone;
    private String role;
    private String address;
    private String farmName;
    private String farmLocation;
    private String farmDescription;
    private String vehicleType;
    private String vehicleNumber;
    private String serviceArea;
}
