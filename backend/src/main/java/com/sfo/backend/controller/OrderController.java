package com.sfo.backend.controller;

import com.sfo.backend.dto.OrderRequest;
import com.sfo.backend.dto.OrderResponse;
import com.sfo.backend.dto.UpdateOrderStatusRequest;
import com.sfo.backend.model.OrderStatus;
import com.sfo.backend.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@Tag(name = "Orders", description = "Order CRUD, bulk JSON import, tracking, and OTP-verified delivery status updates")
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "List orders scoped by caller role (optional status & search filters)")
    public ResponseEntity<List<OrderResponse>> getOrders(
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) String search,
            Authentication authentication
    ) {
        return ResponseEntity.ok(orderService.getOrders(status, search, authentication));
    }

    @GetMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Get a single order by ID (scoped by caller role)")
    public ResponseEntity<OrderResponse> getOrderById(
            @PathVariable String id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(orderService.getOrderById(id, authentication));
    }

    @GetMapping("/track/{trackingCode}")
    @Operation(summary = "Track an order by tracking code")
    public ResponseEntity<OrderResponse> trackOrder(
            @PathVariable String trackingCode,
            Authentication authentication
    ) {
        return ResponseEntity.ok(orderService.trackOrder(trackingCode, authentication));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN')")
    @Operation(summary = "Create a single order")
    public ResponseEntity<OrderResponse> createOrder(@Valid @RequestBody OrderRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.createOrder(request));
    }

    @PostMapping("/bulk")
    @PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN')")
    @Operation(summary = "Bulk import a JSON array of orders")
    public ResponseEntity<List<OrderResponse>> bulkImportOrders(
            @RequestBody @NotEmpty(message = "Order list cannot be empty") List<@Valid OrderRequest> requests
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.bulkImportOrders(requests));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN')")
    @Operation(summary = "Update an existing order")
    public ResponseEntity<OrderResponse> updateOrder(
            @PathVariable String id,
            @Valid @RequestBody OrderRequest request
    ) {
        return ResponseEntity.ok(orderService.updateOrder(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN', 'DRIVER')")
    @Operation(summary = "Update order status (Drivers require customer OTP to mark DELIVERED)")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable String id,
            @Valid @RequestBody UpdateOrderStatusRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(orderService.updateOrderStatus(id, request, authentication));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN')")
    @Operation(summary = "Delete an order by ID")
    public ResponseEntity<Void> deleteOrder(@PathVariable String id) {
        orderService.deleteOrder(id);
        return ResponseEntity.noContent().build();
    }
}
