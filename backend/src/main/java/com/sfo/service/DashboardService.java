package com.sfo.service;

import com.sfo.domain.DriverLocation;
import com.sfo.domain.OptimizationResult;
import com.sfo.dto.response.DashboardResponse;
import com.sfo.repository.DriverLocationRepository;
import com.sfo.repository.OptimizationResultRepository;
import com.sfo.repository.OrderRepository;
import com.sfo.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;

/**
 * Dashboard Service + WebSocket Driver Location Updates.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DashboardService {

    private final OrderRepository orderRepository;
    private final WarehouseRepository warehouseRepository;
    private final OptimizationResultRepository optimizationResultRepository;
    private final DriverLocationRepository driverLocationRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public DashboardResponse getDashboard() {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = startOfDay.plusDays(1);

        long totalOrders = orderRepository.count();
        long pendingOrders = orderRepository.countByStatus("PENDING");
        long inTransitOrders = orderRepository.countByStatus("IN_TRANSIT");
        long deliveredOrders = orderRepository.countByStatus("DELIVERED");
        long rejectedOrders = orderRepository.countByStatus("REJECTED");

        long todayOrders = orderRepository.countByCreatedAtBetween(startOfDay, endOfDay);
        long todayDeliveries = orderRepository.countDeliveredBetween(startOfDay, endOfDay);

        List<OptimizationResult> results = optimizationResultRepository.findTop10ByOrderByCreatedAtDesc();

        double totalRevenue = results.stream()
                .mapToDouble(r -> r.getTotalOrderValue() != null ? r.getTotalOrderValue() : 0).sum();
        double totalFuelCost = results.stream()
                .mapToDouble(r -> r.getEstimatedFuelCost() != null ? r.getEstimatedFuelCost() : 0).sum();
        double totalPenaltySaved = results.stream()
                .mapToDouble(r -> r.getPenaltySaved() != null ? r.getPenaltySaved() : 0).sum();
        double totalDistance = results.stream()
                .mapToDouble(r -> r.getTotalDistanceKm() != null ? r.getTotalDistanceKm() : 0).sum();
        double avgWeightUtil = results.stream()
                .mapToDouble(r -> r.getWeightUtilization() != null ? r.getWeightUtilization() : 0)
                .average().orElse(0);
        double avgVolUtil = results.stream()
                .mapToDouble(r -> r.getVolumeUtilization() != null ? r.getVolumeUtilization() : 0)
                .average().orElse(0);

        double estimatedProfit = totalRevenue - totalFuelCost;
        double profitMargin = totalRevenue > 0 ? (estimatedProfit / totalRevenue) * 100 : 0;

        long totalWarehouses = warehouseRepository.count();

        return DashboardResponse.builder()
                .totalOrders(totalOrders)
                .pendingOrders(pendingOrders)
                .inTransitOrders(inTransitOrders)
                .deliveredOrders(deliveredOrders)
                .rejectedOrders(rejectedOrders)
                .totalRevenue(totalRevenue)
                .totalFuelCost(totalFuelCost)
                .totalPenaltySaved(totalPenaltySaved)
                .estimatedProfit(estimatedProfit)
                .profitMargin(profitMargin)
                .totalWarehouses(totalWarehouses)
                .totalDistanceKm(totalDistance)
                .averageWeightUtilization(avgWeightUtil)
                .averageVolumeUtilization(avgVolUtil)
                .totalOptimizationRuns(results.size())
                .todayOrders(todayOrders)
                .todayDeliveries(todayDeliveries)
                .todayRevenue(0.0) // placeholder
                .todayDistance(0.0) // placeholder
                .build();
    }

    /**
     * Update driver location and broadcast via WebSocket.
     */
    public DriverLocation updateDriverLocation(String driverId, String optimizationId,
                                               double lat, double lon, double speed) {
        DriverLocation location = DriverLocation.builder()
                .driverId(driverId)
                .optimizationResultId(optimizationId)
                .latitude(lat)
                .longitude(lon)
                .speedKmh(speed)
                .recordedAt(LocalDateTime.now())
                .build();

        DriverLocation saved = driverLocationRepository.save(location);

        // Broadcast to all WebSocket subscribers
        messagingTemplate.convertAndSend(
                "/topic/driver-location/" + driverId,
                saved
        );

        log.debug("Driver {} location updated: [{}, {}]", driverId, lat, lon);
        return saved;
    }

    public List<DriverLocation> getDriverTrail(String driverId) {
        return driverLocationRepository.findByDriverIdOrderByRecordedAtAsc(driverId);
    }

    public DriverLocation getLatestDriverLocation(String driverId) {
        return driverLocationRepository.findTopByDriverIdOrderByRecordedAtDesc(driverId)
                .orElse(null);
    }
}
