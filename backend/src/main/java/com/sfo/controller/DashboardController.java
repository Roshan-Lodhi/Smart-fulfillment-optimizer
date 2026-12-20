package com.sfo.controller;

import com.sfo.domain.DriverLocation;
import com.sfo.dto.response.ApiResponse;
import com.sfo.dto.response.DashboardResponse;
import com.sfo.service.DashboardService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Dashboard", description = "Dashboard and tracking APIs")
public class DashboardController {

    private final DashboardService dashboardService;

    @GetMapping("/dashboard")
    @Operation(summary = "Get dashboard KPIs")
    public ResponseEntity<ApiResponse<DashboardResponse>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getDashboard()));
    }

    @PostMapping("/tracking/location")
    @Operation(summary = "Update driver GPS location")
    public ResponseEntity<ApiResponse<DriverLocation>> updateLocation(
            @RequestBody Map<String, Object> body) {
        String driverId = (String) body.get("driverId");
        String optimizationId = (String) body.getOrDefault("optimizationId", "");
        double lat = ((Number) body.get("latitude")).doubleValue();
        double lon = ((Number) body.get("longitude")).doubleValue();
        double speed = body.containsKey("speed") ? ((Number) body.get("speed")).doubleValue() : 0;

        DriverLocation location = dashboardService.updateDriverLocation(driverId, optimizationId, lat, lon, speed);
        return ResponseEntity.ok(ApiResponse.success(location));
    }

    @GetMapping("/tracking/driver/{driverId}/trail")
    @Operation(summary = "Get driver location trail")
    public ResponseEntity<ApiResponse<List<DriverLocation>>> getDriverTrail(@PathVariable String driverId) {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getDriverTrail(driverId)));
    }

    @GetMapping("/tracking/driver/{driverId}/location")
    @Operation(summary = "Get latest driver location")
    public ResponseEntity<ApiResponse<DriverLocation>> getLatestLocation(@PathVariable String driverId) {
        return ResponseEntity.ok(ApiResponse.success(dashboardService.getLatestDriverLocation(driverId)));
    }

    // WebSocket message handler
    @MessageMapping("/driver-location")
    @SendTo("/topic/driver-locations")
    public DriverLocation handleDriverLocation(DriverLocation location) {
        return dashboardService.updateDriverLocation(
                location.getDriverId(),
                location.getOptimizationResultId(),
                location.getLatitude(),
                location.getLongitude(),
                location.getSpeedKmh() != null ? location.getSpeedKmh() : 0
        );
    }
}
