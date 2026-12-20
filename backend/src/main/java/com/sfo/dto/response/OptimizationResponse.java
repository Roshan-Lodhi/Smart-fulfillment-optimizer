package com.sfo.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OptimizationResponse {

    private String id;
    private String warehouseId;
    private String vehicleId;
    private String driverId;
    private String algorithmUsed;
    private String selectionAlgorithm;
    private String status;

    // Order summary
    private int totalOrders;
    private int selectedOrders;
    private int rejectedOrders;
    private List<String> selectedOrderIds;
    private List<String> rejectedOrderIds;

    // Route
    private List<RouteStopDto> routeStops;
    private List<List<Double>> routeCoordinates; // [[lat,lng],...]
    private String osrmPolyline;

    // Metrics
    private Double totalDistanceKm;
    private Integer totalDurationMinutes;
    private Double totalWeightKg;
    private Double totalVolumeCbm;
    private Double weightUtilizationPercent;
    private Double volumeUtilizationPercent;
    private Double estimatedFuelLiters;
    private Double estimatedFuelCost;
    private Double totalOrderValue;
    private Double penaltySaved;
    private Double estimatedProfit;

    // Warehouse start/end coordinates
    private Double warehouseLatitude;
    private Double warehouseLongitude;
    private String warehouseName;
    private String warehouseAddress;

    private LocalDateTime createdAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RouteStopDto {
        private int sequence;
        private String orderId;
        private String orderNumber;
        private String customerName;
        private String customerPhone;
        private String address;
        private Double latitude;
        private Double longitude;
        private Double distanceFromPreviousKm;
        private Integer etaMinutes;
        private LocalDateTime estimatedArrival;
        private Double weightKg;
        private Double volumeCbm;
        private Double orderValue;
        private Double penalty;
        private String status;
        private Boolean isCod;
        private Double codAmount;
    }
}
