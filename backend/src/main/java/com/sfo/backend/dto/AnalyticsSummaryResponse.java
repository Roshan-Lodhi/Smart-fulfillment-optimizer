package com.sfo.backend.dto;

import com.sfo.backend.model.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AnalyticsSummaryResponse {
    private long totalOrders;
    private Map<OrderStatus, Long> ordersByStatus;
    private long totalVehicles;
    private long vehiclesOnRoute;
    private long vehiclesIdle;
    private long vehiclesMaintenance;
    private double fleetUtilizationPct;
    private long totalOptimizationRuns;
    private double totalProfit;
    private double totalPenaltySaved;
    private double averageDistanceKm;
    private double averageFuelCost;
    private double averageWeightUtilPct;
    private double averageVolumeUtilPct;
}
