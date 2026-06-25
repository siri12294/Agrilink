package com.agrilink.dto;
import lombok.AllArgsConstructor;
import lombok.Data;
@Data
@AllArgsConstructor
public class ApiResponse {
    private boolean success;
    private String message;
    private Object data;
    public static ApiResponse ok(String msg, Object data) { return new ApiResponse(true,msg,data); }
    public static ApiResponse err(String msg) { return new ApiResponse(false,msg,null); }
}
