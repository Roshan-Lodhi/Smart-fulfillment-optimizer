package com.sfo.controller;

import com.sfo.domain.Order;
import com.sfo.dto.response.ApiResponse;
import com.sfo.service.OrderService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Orders", description = "Order management APIs")
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    @Operation(summary = "Get all orders")
    public ResponseEntity<ApiResponse<List<Order>>> getAllOrders() {
        return ResponseEntity.ok(ApiResponse.success(orderService.getAllOrders()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get order by ID")
    public ResponseEntity<ApiResponse<Order>> getOrderById(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getOrderById(id)));
    }

    @PostMapping(value = "/upload/csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload orders from CSV file")
    public ResponseEntity<ApiResponse<List<Order>>> uploadCsv(
            @RequestParam("file") MultipartFile file,
            @RequestParam("warehouseId") String warehouseId) {
        try {
            List<Order> orders = orderService.uploadCsv(file, warehouseId);
            return ResponseEntity.ok(ApiResponse.success(
                    "Uploaded " + orders.size() + " orders. Geocoding in progress...", orders));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PostMapping(value = "/upload/excel", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Upload orders from Excel file")
    public ResponseEntity<ApiResponse<List<Order>>> uploadExcel(
            @RequestParam("file") MultipartFile file,
            @RequestParam("warehouseId") String warehouseId) {
        try {
            List<Order> orders = orderService.uploadExcel(file, warehouseId);
            return ResponseEntity.ok(ApiResponse.success(
                    "Uploaded " + orders.size() + " orders. Geocoding in progress...", orders));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        }
    }

    @PutMapping("/{id}/status")
    @Operation(summary = "Update order status")
    public ResponseEntity<ApiResponse<Order>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ApiResponse.success(
                orderService.updateOrderStatus(id, body.get("status"))));
    }

    @PutMapping("/{id}/coordinates")
    @Operation(summary = "Manually set coordinates for an order")
    public ResponseEntity<ApiResponse<Order>> setCoordinates(
            @PathVariable String id,
            @RequestBody Map<String, Double> body) {
        return ResponseEntity.ok(ApiResponse.success(
                orderService.setManualCoordinates(id, body.get("lat"), body.get("lon"))));
    }

    @PostMapping("/geocode/retry")
    @Operation(summary = "Retry geocoding for all failed orders")
    public ResponseEntity<ApiResponse<String>> retryGeocode() {
        orderService.retryFailedGeocodings();
        return ResponseEntity.ok(ApiResponse.success("Geocoding retry triggered"));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete an order")
    public ResponseEntity<ApiResponse<Void>> deleteOrder(@PathVariable String id) {
        orderService.deleteOrder(id);
        return ResponseEntity.ok(ApiResponse.success("Order deleted", null));
    }
}
