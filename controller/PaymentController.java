package com.agrilink.controller;

import com.agrilink.dto.ApiResponse;
import com.agrilink.dto.OrderRequest;
import com.agrilink.entity.Order;
import com.agrilink.entity.PreOrder;
import com.agrilink.entity.User;
import com.agrilink.repository.OrderRepository;
import com.agrilink.repository.PreOrderRepository;
import com.agrilink.repository.UserRepository;
import com.agrilink.service.OrderService;
import com.agrilink.service.PreOrderService;
import com.agrilink.service.RazorpayService;
import com.agrilink.dto.PreOrderRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/payment")
@RequiredArgsConstructor
public class PaymentController {

    private final RazorpayService razorpayService;
    private final OrderService orderService;
    private final PreOrderService preOrderService;
    private final OrderRepository orderRepo;
    private final PreOrderRepository preOrderRepo;
    private final UserRepository userRepo;

    private User getUser(Authentication auth) {
        return userRepo.findByEmail(auth.getName()).orElseThrow();
    }

    // ─────────────────────────────────────────────────────────────────
    // REGULAR ORDER: Create Razorpay order first, then place DB order
    // ─────────────────────────────────────────────────────────────────

    /**
     * Step 1 (Online pay): Create a Razorpay order and a pending DB order.
     * Returns { razorpayOrderId, dbOrderId, amount, keyId }
     */
    @PostMapping("/order/create")
    public ResponseEntity<?> createOrderPayment(Authentication auth,
                                                 @RequestBody OrderRequest req) {
        try {
            User user = getUser(auth);
            // Place order in DB first (status PENDING, paymentStatus PENDING)
            Order order = orderService.placeOrder(user.getId(), req);

            // Create Razorpay order for the total amount
            Map<String, Object> rzpOrder = razorpayService.createOrder(
                order.getTotalAmount(), order.getOrderNumber()
            );

            // Save razorpay order ID to DB order
            order.setRazorpayOrderId((String) rzpOrder.get("id"));
            order.setPaymentStatus("PENDING");
            orderRepo.save(order);

            return ResponseEntity.ok(ApiResponse.ok("Razorpay order created", Map.of(
                "razorpayOrderId", rzpOrder.get("id"),
                "amount",          rzpOrder.get("amount"),
                "currency",        rzpOrder.get("currency"),
                "keyId",           rzpOrder.get("keyId"),
                "dbOrderId",       order.getId(),
                "orderNumber",     order.getOrderNumber()
            )));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    /**
     * Step 2 (Online pay): Verify Razorpay signature and mark order as PAID.
     */
    @PostMapping("/order/verify")
    public ResponseEntity<?> verifyOrderPayment(Authentication auth,
                                                  @RequestBody Map<String, String> body) {
        try {
            String razorpayOrderId   = body.get("razorpayOrderId");
            String razorpayPaymentId = body.get("razorpayPaymentId");
            String razorpaySignature = body.get("razorpaySignature");
            Long dbOrderId           = Long.parseLong(body.get("dbOrderId"));

            boolean valid = razorpayService.verifySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
            if (!valid) return ResponseEntity.badRequest().body(ApiResponse.err("Payment verification failed. Possible tampering detected."));

            Order order = orderRepo.findById(dbOrderId).orElseThrow();
            order.setRazorpayPaymentId(razorpayPaymentId);
            order.setPaymentStatus("PAID");
            orderRepo.save(order);

            return ResponseEntity.ok(ApiResponse.ok("Payment verified successfully", order));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    /**
     * COD Order: Place order directly with paymentStatus = COD (no Razorpay).
     */
    @PostMapping("/order/cod")
    public ResponseEntity<?> placeCodOrder(Authentication auth, @RequestBody OrderRequest req) {
        try {
            User user = getUser(auth);
            Order order = orderService.placeOrder(user.getId(), req);
            order.setPaymentStatus("COD");
            orderRepo.save(order);
            return ResponseEntity.ok(ApiResponse.ok("Order placed (Cash on Delivery)", order));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    // ─────────────────────────────────────────────────────────────────
    // PRE-ORDER: 20% token payment upfront via Razorpay
    // ─────────────────────────────────────────────────────────────────

    /**
     * Step 1 (Pre-order online): Create Razorpay order for 20% token amount.
     */
    @PostMapping("/preorder/create")
    public ResponseEntity<?> createPreOrderPayment(Authentication auth,
                                                     @RequestBody PreOrderRequest req) {
        try {
            User user = getUser(auth);
            PreOrder preOrder = preOrderService.placePreOrder(user.getId(), req);

            double tokenAmount = Math.round(preOrder.getTotalAmount() * 0.20 * 100.0) / 100.0;
            Map<String, Object> rzpOrder = razorpayService.createOrder(tokenAmount, preOrder.getPreOrderNumber());

            preOrder.setTokenAmount(tokenAmount);
            preOrder.setRazorpayOrderId((String) rzpOrder.get("id"));
            preOrder.setTokenPaymentStatus("PENDING");
            preOrderRepo.save(preOrder);

            return ResponseEntity.ok(ApiResponse.ok("Razorpay pre-order token created", Map.of(
                "razorpayOrderId",  rzpOrder.get("id"),
                "amount",           rzpOrder.get("amount"),
                "currency",         rzpOrder.get("currency"),
                "keyId",            rzpOrder.get("keyId"),
                "dbPreOrderId",     preOrder.getId(),
                "preOrderNumber",   preOrder.getPreOrderNumber(),
                "tokenAmount",      tokenAmount,
                "totalAmount",      preOrder.getTotalAmount()
            )));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    /**
     * Step 2 (Pre-order online): Verify token payment signature and mark pre-order token as PAID.
     */
    @PostMapping("/preorder/verify")
    public ResponseEntity<?> verifyPreOrderPayment(Authentication auth,
                                                     @RequestBody Map<String, String> body) {
        try {
            String razorpayOrderId   = body.get("razorpayOrderId");
            String razorpayPaymentId = body.get("razorpayPaymentId");
            String razorpaySignature = body.get("razorpaySignature");
            Long dbPreOrderId        = Long.parseLong(body.get("dbPreOrderId"));

            boolean valid = razorpayService.verifySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
            if (!valid) return ResponseEntity.badRequest().body(ApiResponse.err("Token payment verification failed."));

            PreOrder preOrder = preOrderRepo.findById(dbPreOrderId).orElseThrow();
            preOrder.setRazorpayPaymentId(razorpayPaymentId);
            preOrder.setTokenPaymentStatus("PAID");
            preOrderRepo.save(preOrder);

            return ResponseEntity.ok(ApiResponse.ok("Token payment verified", preOrder));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }

    /**
     * COD Pre-order: Skip token payment, mark as WAIVED.
     */
    @PostMapping("/preorder/cod")
    public ResponseEntity<?> placeCodPreOrder(Authentication auth, @RequestBody PreOrderRequest req) {
        try {
            User user = getUser(auth);
            PreOrder preOrder = preOrderService.placePreOrder(user.getId(), req);
            preOrder.setTokenPaymentStatus("WAIVED");
            preOrderRepo.save(preOrder);
            return ResponseEntity.ok(ApiResponse.ok("Pre-order placed (pay on delivery)", preOrder));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage()));
        }
    }
}
