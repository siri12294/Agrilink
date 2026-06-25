package com.agrilink.service;

import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Map;

@Service
@Slf4j
public class RazorpayService {

    @Value("${razorpay.key.id}")
    private String keyId;

    @Value("${razorpay.key.secret}")
    private String keySecret;

    /**
     * Create a Razorpay order. Amount must be in rupees (we convert to paise here).
     * Returns the Razorpay order object as a Map with id, amount, currency, etc.
     */
    public Map<String, Object> createOrder(double amountInRupees, String receiptId) throws RazorpayException {
        RazorpayClient client = new RazorpayClient(keyId, keySecret);
        JSONObject options = new JSONObject();
        options.put("amount", (int) (amountInRupees * 100)); // paise
        options.put("currency", "INR");
        options.put("receipt", receiptId);
        options.put("payment_capture", 1); // auto-capture

        com.razorpay.Order order = client.orders.create(options);
        JSONObject json = order.toJson();

        return Map.of(
            "id",       json.getString("id"),
            "amount",   json.getInt("amount"),
            "currency", json.getString("currency"),
            "receipt",  json.getString("receipt"),
            "keyId",    keyId   // send key to frontend so it can open the Razorpay popup
        );
    }

    /**
     * Verify that the payment signature from the Razorpay callback is authentic.
     * Razorpay signs: HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, secret)
     */
    public boolean verifySignature(String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {
        try {
            String payload = razorpayOrderId + "|" + razorpayPaymentId;
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(keySecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(secretKey);
            byte[] hash = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            String generated = HexFormat.of().formatHex(hash);
            return generated.equals(razorpaySignature);
        } catch (Exception e) {
            log.error("Signature verification error: {}", e.getMessage());
            return false;
        }
    }
}
