package com.timevo.store.service;

import com.timevo.store.dto.OrderDTO;
import com.timevo.store.dto.OrderItemDTO;
import com.timevo.store.dto.OrderRequest;
import com.timevo.store.model.*;
import com.timevo.store.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@Transactional
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CartItemRepository cartItemRepository;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private PaymentRepository paymentRepository;

    public OrderDTO checkout(String username, OrderRequest orderRequest) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<CartItem> cartItems = cartItemRepository.findByUser(user);
        if (cartItems.isEmpty()) {
            throw new IllegalStateException("Cannot checkout an empty cart");
        }

        BigDecimal totalAmount = BigDecimal.ZERO;
        
        // Stock and subtotal check
        for (CartItem item : cartItems) {
            Product product = item.getProduct();
            if (product.getStock() < item.getQuantity()) {
                throw new IllegalArgumentException("Insufficient stock for product: " + product.getName());
            }
            
            BigDecimal itemTotal = product.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
            totalAmount = totalAmount.add(itemTotal);
        }

        // Generate Order ID
        String orderNumber = "ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        // Create Order
        Order order = new Order(
                orderNumber,
                user,
                totalAmount,
                "PENDING", // Initial Status
                orderRequest.getCustomerName(),
                orderRequest.getShippingAddress(),
                orderRequest.getPhone()
        );

        // Deduct inventory and create order items
        for (CartItem item : cartItems) {
            Product product = item.getProduct();
            // Deduct stock
            product.setStock(product.getStock() - item.getQuantity());
            productRepository.save(product);

            // Create Order Item
            OrderItem orderItem = new OrderItem(
                    order,
                    product,
                    item.getQuantity(),
                    product.getPrice() // capture snapshot price
            );
            order.addOrderItem(orderItem);
        }

        Order savedOrder = orderRepository.save(order);

        // Process Payment (Simulated)
        String payStatus = "COMPLETED"; // If cash on delivery or credit card, default to COMPLETED for simplicity
        if ("COD".equalsIgnoreCase(orderRequest.getPaymentMethod())) {
            payStatus = "PENDING"; // Cash on Delivery is pending until delivered
        }
        
        String txId = "TX-" + UUID.randomUUID().toString().substring(0, 10).toUpperCase();
        Payment payment = new Payment(
                savedOrder,
                orderRequest.getPaymentMethod(),
                payStatus,
                txId,
                totalAmount
        );
        paymentRepository.save(payment);

        // Clear cart
        cartItemRepository.deleteByUser(user);

        return mapToDTO(savedOrder);
    }

    public List<OrderDTO> getOrderHistory(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return orderRepository.findByUserOrderByCreatedAtDesc(user).stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public List<OrderDTO> getAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public OrderDTO updateOrderStatus(Long orderId, String status) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        
        String cleanStatus = status.toUpperCase();
        if (!cleanStatus.equals("PENDING") && !cleanStatus.equals("SHIPPED") && 
            !cleanStatus.equals("DELIVERED") && !cleanStatus.equals("CANCELLED")) {
            throw new IllegalArgumentException("Invalid order status: " + status);
        }

        order.setStatus(cleanStatus);
        
        // If order is delivered, mark COD payment as completed
        if ("DELIVERED".equals(cleanStatus)) {
            paymentRepository.findByOrder(order).ifPresent(payment -> {
                if ("PENDING".equals(payment.getPaymentStatus())) {
                    payment.setPaymentStatus("COMPLETED");
                    paymentRepository.save(payment);
                }
            });
        }

        Order saved = orderRepository.save(order);
        return mapToDTO(saved);
    }

    public OrderDTO getOrderDetails(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        return mapToDTO(order);
    }

    private OrderDTO mapToDTO(Order order) {
        Payment payment = paymentRepository.findByOrder(order).orElse(null);
        String paymentMethod = payment != null ? payment.getPaymentMethod() : "N/A";
        String paymentStatus = payment != null ? payment.getPaymentStatus() : "N/A";

        List<OrderItemDTO> items = order.getOrderItems().stream()
                .map(item -> new OrderItemDTO(
                        item.getId(),
                        item.getProduct().getId(),
                        item.getProduct().getName(),
                        item.getProduct().getBrand(),
                        item.getProduct().getImageUrl(),
                        item.getQuantity(),
                        item.getPrice()
                ))
                .collect(Collectors.toList());

        return new OrderDTO(
                order.getId(),
                order.getOrderNumber(),
                order.getUser().getUsername(),
                order.getTotalAmount(),
                order.getStatus(),
                order.getCustomerName(),
                order.getShippingAddress(),
                order.getPhone(),
                order.getCreatedAt(),
                paymentMethod,
                paymentStatus,
                items
        );
    }
}
