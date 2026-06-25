package com.agrilink.service;
import com.agrilink.dto.*;
import com.agrilink.entity.*;
import com.agrilink.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ProductService {
    private final ProductRepository productRepo;
    private final UserRepository userRepo;
    private final ReviewRepository reviewRepo;
    private final OrderRepository orderRepo;
    private final FileService fileService;

    public Product createProduct(Long farmerId, ProductRequest req, MultipartFile image) throws IOException {
        User farmer = userRepo.findById(farmerId).orElseThrow();
        String imageUrl = null;
        if (image != null && !image.isEmpty()) imageUrl = fileService.saveFile(image);
        Product p = Product.builder()
                .name(req.getName()).description(req.getDescription())
                .price(req.getPrice()).quantity(req.getQuantity())
                .unit(req.getUnit()).category(req.getCategory())
                .location(req.getLocation()).harvestDate(req.getHarvestDate())
                .farmer(farmer).imageUrl(imageUrl)
                .offerName(req.getOfferName())
                .offerDiscountPercent(req.getOfferDiscountPercent())
                .offerStartDate(req.getOfferStartDate())
                .offerEndDate(req.getOfferEndDate())
                .offerActive(req.isOfferActive())
                .preOrderEnabled(req.isPreOrderEnabled())
                .preOrderDeadline(req.getPreOrderDeadline())
                .preOrderMaxQuantity(req.getPreOrderMaxQuantity())
                .build();
        return productRepo.save(p);
    }

    public List<Product> getAllProducts() {
        return productRepo.findByStatusNot(Product.ProductStatus.DELETED);
    }

    public List<Product> searchProducts(String q) { return productRepo.searchProducts(q); }

    public List<Product> getProductsByFarmer(Long farmerId) { return productRepo.findByFarmerId(farmerId); }

    public Product getProduct(Long id) {
        return productRepo.findById(id).orElseThrow(() -> new RuntimeException("Product not found"));
    }

    public Product updateProduct(Long productId, Long farmerId, ProductRequest req, MultipartFile image) throws IOException {
        Product p = productRepo.findById(productId).orElseThrow();
        if (!p.getFarmer().getId().equals(farmerId)) throw new RuntimeException("Not authorized");
        p.setName(req.getName()); p.setDescription(req.getDescription());
        p.setPrice(req.getPrice()); p.setQuantity(req.getQuantity());
        p.setUnit(req.getUnit()); p.setCategory(req.getCategory());
        p.setLocation(req.getLocation());
        p.setOfferName(req.getOfferName());
        p.setOfferDiscountPercent(req.getOfferDiscountPercent());
        p.setOfferStartDate(req.getOfferStartDate());
        p.setOfferEndDate(req.getOfferEndDate());
        p.setOfferActive(req.isOfferActive());
        p.setPreOrderEnabled(req.isPreOrderEnabled());
        p.setPreOrderDeadline(req.getPreOrderDeadline());
        p.setPreOrderMaxQuantity(req.getPreOrderMaxQuantity());
        if (image != null && !image.isEmpty()) p.setImageUrl(fileService.saveFile(image));
        p.setStatus(req.getQuantity() <= 0 ? Product.ProductStatus.OUT_OF_STOCK : Product.ProductStatus.AVAILABLE);
        return productRepo.save(p);
    }

    public void deleteProduct(Long productId, Long farmerId) {
        Product p = productRepo.findById(productId).orElseThrow();
        if (!p.getFarmer().getId().equals(farmerId)) throw new RuntimeException("Not authorized");
        p.setStatus(Product.ProductStatus.DELETED);
        productRepo.save(p);
    }

    public Review addReview(Long customerId, ReviewRequest req) {
        User customer = userRepo.findById(customerId).orElseThrow();
        Product product = productRepo.findById(req.getProductId()).orElseThrow();
        Review review = Review.builder().customer(customer).product(product)
                .rating(req.getRating()).comment(req.getComment()).build();
        return reviewRepo.save(review);
    }

    public List<Review> getReviews(Long productId) {
        Product p = productRepo.findById(productId).orElseThrow();
        return reviewRepo.findByProduct(p);
    }

    public List<String> getCategories() { return productRepo.findAllCategories(); }

    public boolean canReview(Long customerId, Long productId) {
        return orderRepo.hasDeliveredOrderWithProduct(customerId, productId);
    }
}
