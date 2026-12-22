package com.sfo.backend.service;

import com.sfo.backend.dto.OrderRequest;
import com.sfo.backend.dto.OrderResponse;
import com.sfo.backend.dto.UpdateOrderStatusRequest;
import com.sfo.backend.exception.DuplicateResourceException;
import com.sfo.backend.exception.ResourceNotFoundException;
import com.sfo.backend.model.Order;
import com.sfo.backend.model.OrderStatus;
import com.sfo.backend.model.Role;
import com.sfo.backend.model.User;
import com.sfo.backend.repository.OrderRepository;
import com.sfo.backend.repository.UserRepository;
import com.sfo.backend.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OrderService {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;

    public List<OrderResponse> getOrders(OrderStatus status, String search, Authentication authentication) {
        User currentUser = resolveCurrentUser(authentication);
        Role role = currentUser.getRole();
        String query = search != null ? search.trim().toLowerCase(Locale.ROOT) : "";

        List<Order> baseOrders = switch (role) {
            case SUPER_ADMIN, WAREHOUSE_MANAGER -> orderRepository.findAll();
            case DRIVER -> orderRepository.findByAssignedDriverId(currentUser.getId());
            case CUSTOMER -> orderRepository.findByCustomerEmailIgnoreCase(currentUser.getEmail());
        };

        boolean includeOtp = role != Role.DRIVER;

        return baseOrders.stream()
                .filter(order -> status == null || order.getStatus() == status)
                .filter(order -> query.isEmpty()
                        || matches(order.getTrackingCode(), query)
                        || matches(order.getCustomerName(), query)
                        || matches(order.getCustomerEmail(), query)
                        || matches(order.getAddress(), query))
                .map(order -> OrderResponse.from(order, includeOtp))
                .toList();
    }

    public OrderResponse getOrderById(String id, Authentication authentication) {
        User currentUser = resolveCurrentUser(authentication);
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));
        enforceReadAccess(order, currentUser);
        return OrderResponse.from(order, currentUser.getRole() != Role.DRIVER);
    }

    public OrderResponse trackOrder(String trackingCode, Authentication authentication) {
        Order order = orderRepository.findByTrackingCodeIgnoreCase(trackingCode.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with tracking code: " + trackingCode));

        if (authentication == null || !authentication.isAuthenticated()
                || "anonymousUser".equals(authentication.getPrincipal())) {
            OrderResponse publicView = OrderResponse.from(order, false);
            publicView.setCustomerEmail(null);
            return publicView;
        }

        User currentUser = resolveCurrentUser(authentication);
        enforceReadAccess(order, currentUser);
        return OrderResponse.from(order, currentUser.getRole() != Role.DRIVER);
    }

    public OrderResponse createOrder(OrderRequest request) {
        String code = resolveTrackingCode(request.getTrackingCode());
        if (orderRepository.existsByTrackingCodeIgnoreCase(code)) {
            throw new DuplicateResourceException("Order with tracking code '" + code + "' already exists");
        }

        Order order = buildOrderFromRequest(request, code);
        return OrderResponse.from(orderRepository.save(order));
    }

    public List<OrderResponse> bulkImportOrders(List<OrderRequest> requests) {
        Set<String> batchCodes = new HashSet<>();
        List<Order> toSave = new ArrayList<>(requests.size());

        for (OrderRequest req : requests) {
            String code = resolveTrackingCode(req.getTrackingCode());
            String normalized = code.toUpperCase(Locale.ROOT);
            if (!batchCodes.add(normalized) || orderRepository.existsByTrackingCodeIgnoreCase(normalized)) {
                throw new DuplicateResourceException("Duplicate tracking code in bulk import: '" + normalized + "'");
            }
            toSave.add(buildOrderFromRequest(req, normalized));
        }

        return orderRepository.saveAll(toSave)
                .stream()
                .map(OrderResponse::from)
                .toList();
    }

    public OrderResponse updateOrder(String id, OrderRequest request) {
        Order existing = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        if (request.getTrackingCode() != null && !request.getTrackingCode().isBlank()) {
            String newCode = request.getTrackingCode().trim().toUpperCase(Locale.ROOT);
            if (!existing.getTrackingCode().equalsIgnoreCase(newCode)
                    && orderRepository.existsByTrackingCodeIgnoreCase(newCode)) {
                throw new DuplicateResourceException("Order with tracking code '" + newCode + "' already exists");
            }
            existing.setTrackingCode(newCode);
        }

        existing.setCustomerName(request.getCustomerName().trim());
        existing.setCustomerEmail(request.getCustomerEmail().trim().toLowerCase(Locale.ROOT));
        existing.setAddress(request.getAddress().trim());
        existing.setLocation(new GeoJsonPoint(request.getLongitude(), request.getLatitude()));
        existing.setWeight(request.getWeight());
        existing.setVolume(request.getVolume());
        existing.setValue(request.getValue());
        existing.setPenalty(request.getPenalty());
        existing.setDueBy(request.getDueBy().trim());
        if (request.getStatus() != null) {
            existing.setStatus(request.getStatus());
        }
        existing.setAssignedVehicleId(request.getAssignedVehicleId());
        existing.setAssignedDriverId(request.getAssignedDriverId());
        if (request.getOtp() != null && !request.getOtp().isBlank()) {
            existing.setOtp(request.getOtp().trim());
        }

        return OrderResponse.from(orderRepository.save(existing));
    }

    public OrderResponse updateOrderStatus(
            String id,
            UpdateOrderStatusRequest request,
            Authentication authentication
    ) {
        User currentUser = resolveCurrentUser(authentication);
        Order existing = orderRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found with id: " + id));

        if (currentUser.getRole() == Role.DRIVER) {
            if (existing.getAssignedDriverId() == null
                    || !existing.getAssignedDriverId().equals(currentUser.getId())) {
                throw new AccessDeniedException("Drivers may only update orders assigned to them");
            }
            if (request.getStatus() == OrderStatus.DELIVERED) {
                validateDeliveryOtp(existing, request.getOtp());
            }
        } else if (request.getStatus() == OrderStatus.DELIVERED
                && request.getOtp() != null
                && !request.getOtp().isBlank()) {
            validateDeliveryOtp(existing, request.getOtp());
        }

        existing.setStatus(request.getStatus());
        Order saved = orderRepository.save(existing);
        return OrderResponse.from(saved, currentUser.getRole() != Role.DRIVER);
    }

    public void deleteOrder(String id) {
        if (!orderRepository.existsById(id)) {
            throw new ResourceNotFoundException("Order not found with id: " + id);
        }
        orderRepository.deleteById(id);
    }

    private void validateDeliveryOtp(Order order, String providedOtp) {
        if (providedOtp == null || providedOtp.isBlank()) {
            throw new IllegalArgumentException("Delivery OTP is required to complete delivery");
        }
        if (order.getOtp() == null || !order.getOtp().equals(providedOtp.trim())) {
            throw new IllegalArgumentException("Invalid delivery OTP");
        }
    }

    private void enforceReadAccess(Order order, User currentUser) {
        switch (currentUser.getRole()) {
            case SUPER_ADMIN, WAREHOUSE_MANAGER -> {
                // Full access
            }
            case DRIVER -> {
                if (order.getAssignedDriverId() == null
                        || !order.getAssignedDriverId().equals(currentUser.getId())) {
                    throw new AccessDeniedException("You are not assigned to this order");
                }
            }
            case CUSTOMER -> {
                if (order.getCustomerEmail() == null
                        || !order.getCustomerEmail().equalsIgnoreCase(currentUser.getEmail())) {
                    throw new AccessDeniedException("You may only view your own orders");
                }
            }
        }
    }

    private Order buildOrderFromRequest(OrderRequest request, String trackingCode) {
        String otp = (request.getOtp() != null && !request.getOtp().isBlank())
                ? request.getOtp().trim()
                : generateFourDigitOtp();

        return Order.builder()
                .trackingCode(trackingCode)
                .customerName(request.getCustomerName().trim())
                .customerEmail(request.getCustomerEmail().trim().toLowerCase(Locale.ROOT))
                .address(request.getAddress().trim())
                .location(new GeoJsonPoint(request.getLongitude(), request.getLatitude()))
                .weight(request.getWeight())
                .volume(request.getVolume())
                .value(request.getValue())
                .penalty(request.getPenalty())
                .dueBy(request.getDueBy().trim())
                .status(request.getStatus() != null ? request.getStatus() : OrderStatus.PENDING)
                .assignedVehicleId(request.getAssignedVehicleId())
                .assignedDriverId(request.getAssignedDriverId())
                .otp(otp)
                .createdAt(Instant.now())
                .build();
    }

    private User resolveCurrentUser(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails details) {
            return details.getUser();
        }
        String email = authentication != null ? authentication.getName() : "";
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }

    private String resolveTrackingCode(String supplied) {
        if (supplied != null && !supplied.isBlank()) {
            return supplied.trim().toUpperCase(Locale.ROOT);
        }
        return "SFO-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT);
    }

    private String generateFourDigitOtp() {
        return String.format("%04d", 1000 + RANDOM.nextInt(9000));
    }

    private boolean matches(String value, String query) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(query);
    }
}
