package com.sfo.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardResponse {

    // Order KPIs
    private long totalOrders;
    private long pendingOrders;
    private long inTransitOrders;
    private long deliveredOrders;
    private long rejectedOrders;

    // Financial KPIs
    private Double totalRevenue;
    private Double totalFuelCost;
    private Double totalPenaltySaved;
    private Double estimatedProfit;
    private Double profitMargin;

    // Fleet KPIs
    private long totalVehicles;
    private long activeVehicles;
    private long totalDrivers;
    private long activeDrivers;
    private long totalWarehouses;

    // Route KPIs
    private Double totalDistanceKm;
    private Double averageWeightUtilization;
    private Double averageVolumeUtilization;
    private int totalOptimizationRuns;

    // Today's snapshot
    private long todayOrders;
    private long todayDeliveries;
    private Double todayRevenue;
    private Double todayDistance;
}
