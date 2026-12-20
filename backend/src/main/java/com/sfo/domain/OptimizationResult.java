package com.sfo.domain;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "optimization_results")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OptimizationResult {

    @Id
    private String id;

    private String warehouseId;
    private String vehicleId;
    private String driverId;

    // Algorithm used
    private String algorithmUsed;   // HELD_KARP, NEAREST_NEIGHBOR_2OPT
    private String selectionAlgorithm; // KNAPSACK_2D

    // Input params
    private Double vehicleMaxWeightKg;
    private Double vehicleMaxVolumeCbm;
    private Double fuelPricePerLiter;
    private Double fuelEfficiencyKmPerLiter;
    private Integer shiftDurationMinutes;

    // Selected Orders
    private List<String> selectedOrderIds;
    private List<String> rejectedOrderIds;
    private List<Integer> visitSequence; // indices in selectedOrderIds

    // Route Details
    private List<RouteStop> routeStops;

    // OSRM Polyline
    private String osrmPolyline;        // encoded polyline from OSRM
    private List<List<Double>> routeCoordinates; // [[lat,lng], ...]

    // Metrics
    private Double totalDistanceKm;
    private Integer totalDurationMinutes;
    private Double totalWeightKg;
    private Double totalVolumeCbm;
    private Double weightUtilization;     // %
    private Double volumeUtilization;     // %
    private Double estimatedFuelLiters;
    private Double estimatedFuelCost;
    private Double totalOrderValue;
    private Double penaltySaved;
    private Double estimatedProfit;
    private Integer stopCount;

    // Status
    private String status; // PENDING, RUNNING, COMPLETED, FAILED, DISPATCHED

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RouteStop {
        private Integer sequence;
        private String orderId;
        private String customerName;
        private String address;
        private Double latitude;
        private Double longitude;
        private Double distanceFromPreviousKm;
        private Integer etaMinutes;
        private LocalDateTime estimatedArrival;
        private String status; // PENDING, ARRIVED, DELIVERED, FAILED
    }
}
