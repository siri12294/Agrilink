package com.agrilink.controller;
import com.agrilink.dto.ApiResponse;
import com.agrilink.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {
    private final ProductRepository productRepo;

    @GetMapping("/price-prediction/{productId}")
    public ResponseEntity<?> predictPrice(@PathVariable Long productId,
                                           @RequestParam(defaultValue="6") int months) {
        try {
            var product = productRepo.findById(productId).orElseThrow();
            double basePrice = product.getPrice();
            List<Map<String,Object>> predictions = new ArrayList<>();
            String[] monthNames = {"Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"};
            java.time.LocalDateTime now = java.time.LocalDateTime.now();
            Random rand = new Random(productId);
            double[] seasonalFactors = {0.95,0.92,0.98,1.05,1.10,1.08,1.02,0.97,1.03,1.07,1.04,0.96};
            for(int i=1;i<=months;i++) {
                java.time.LocalDateTime future = now.plusMonths(i);
                int monthIdx = future.getMonthValue()-1;
                double seasonal = seasonalFactors[monthIdx];
                double trend = 1 + (0.02*i);
                double noise = 1 + (rand.nextDouble()-0.5)*0.04;
                double predictedPrice = basePrice * seasonal * trend * noise;
                Map<String,Object> point = new LinkedHashMap<>();
                point.put("month",monthNames[monthIdx]+" "+future.getYear());
                point.put("predictedPrice",Math.round(predictedPrice*100.0)/100.0);
                point.put("minPrice",Math.round(predictedPrice*0.92*100.0)/100.0);
                point.put("maxPrice",Math.round(predictedPrice*1.08*100.0)/100.0);
                point.put("confidence",Math.max(60,95-(i*4)));
                predictions.add(point);
            }
            Map<String,Object> result = new LinkedHashMap<>();
            result.put("productName",product.getName());
            result.put("currentPrice",basePrice);
            result.put("predictions",predictions);
            result.put("trend",predictions.get(predictions.size()-1));
            String advice;
            double lastPred = (double)((Map<?,?>)predictions.get(predictions.size()-1)).get("predictedPrice");
            if(lastPred>basePrice*1.05) advice="Prices are expected to RISE. Consider buying now!";
            else if(lastPred<basePrice*0.95) advice="Prices may DROP. You might want to wait.";
            else advice="Prices are expected to remain STABLE.";
            result.put("advice",advice);
            return ResponseEntity.ok(ApiResponse.ok("ok",result));
        } catch(Exception e) { return ResponseEntity.badRequest().body(ApiResponse.err(e.getMessage())); }
    }
}
