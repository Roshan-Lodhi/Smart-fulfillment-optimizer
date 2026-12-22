package com.sfo.backend.service;

import com.sfo.backend.dto.AnalyticsSummaryResponse;
import com.sfo.backend.model.OptimizationKpis;
import com.sfo.backend.model.OptimizationRun;
import com.sfo.backend.model.Order;
import com.sfo.backend.model.OrderStatus;
import com.sfo.backend.model.Vehicle;
import com.sfo.backend.model.VehicleStatus;
import com.sfo.backend.repository.OptimizationRunRepository;
import com.sfo.backend.repository.OrderRepository;
import com.sfo.backend.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final OrderRepository orderRepository;
    private final VehicleRepository vehicleRepository;
    private final OptimizationRunRepository optimizationRunRepository;

    public AnalyticsSummaryResponse getSummary() {
        List<Order> allOrders = orderRepository.findAll();
        Map<OrderStatus, Long> byStatus = new EnumMap<>(OrderStatus.class);
        for (OrderStatus status : OrderStatus.values()) {
            byStatus.put(status, 0L);
        }
        for (Order order : allOrders) {
            OrderStatus st = order.getStatus() != null ? order.getStatus() : OrderStatus.PENDING;
            byStatus.merge(st, 1L, Long::sum);
        }

        List<Vehicle> allVehicles = vehicleRepository.findAll();
        long onRoute = allVehicles.stream().filter(v -> v.getStatus() == VehicleStatus.ON_ROUTE).count();
        long idle = allVehicles.stream().filter(v -> v.getStatus() == VehicleStatus.IDLE).count();
        long maintenance = allVehicles.stream().filter(v -> v.getStatus() == VehicleStatus.MAINTENANCE).count();
        double fleetUtilPct = allVehicles.isEmpty()
                ? 0.0
                : round1((onRoute * 100.0) / allVehicles.size());

        List<OptimizationRun> runs = optimizationRunRepository.findAll();
        double totalProfit = 0.0;
        double totalPenaltySaved = 0.0;
        double totalDistance = 0.0;
        double totalFuel = 0.0;
        double totalWeightUtil = 0.0;
        double totalVolumeUtil = 0.0;
        int runsWithKpis = 0;

        for (OptimizationRun run : runs) {
            OptimizationKpis kpis = run.getKpis();
            if (kpis != null) {
                runsWithKpis++;
                totalProfit += kpis.getProfit();
                totalPenaltySaved += kpis.getPenaltySaved();
                totalDistance += kpis.getDistanceKm();
                totalFuel += kpis.getFuelCost();
                totalWeightUtil += kpis.getWeightUtilPct();
                totalVolumeUtil += kpis.getVolumeUtilPct();
            }
        }

        double avgDistance = runsWithKpis > 0 ? round1(totalDistance / runsWithKpis) : 0.0;
        double avgFuel = runsWithKpis > 0 ? round1(totalFuel / runsWithKpis) : 0.0;
        double avgWeightUtil = runsWithKpis > 0 ? round1(totalWeightUtil / runsWithKpis) : 0.0;
        double avgVolumeUtil = runsWithKpis > 0 ? round1(totalVolumeUtil / runsWithKpis) : 0.0;

        return AnalyticsSummaryResponse.builder()
                .totalOrders(allOrders.size())
                .ordersByStatus(byStatus)
                .totalVehicles(allVehicles.size())
                .vehiclesOnRoute(onRoute)
                .vehiclesIdle(idle)
                .vehiclesMaintenance(maintenance)
                .fleetUtilizationPct(fleetUtilPct)
                .totalOptimizationRuns(runs.size())
                .totalProfit(round1(totalProfit))
                .totalPenaltySaved(round1(totalPenaltySaved))
                .averageDistanceKm(avgDistance)
                .averageFuelCost(avgFuel)
                .averageWeightUtilPct(avgWeightUtil)
                .averageVolumeUtilPct(avgVolumeUtil)
                .build();
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }
}
