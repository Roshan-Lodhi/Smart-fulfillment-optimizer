package com.sfo.service;

import com.sfo.algorithm.DistanceCalculator;
import com.sfo.algorithm.HeldKarpTSP;
import com.sfo.algorithm.KnapsackAlgorithm;
import com.sfo.algorithm.NearestNeighborTSP;
import com.sfo.domain.OptimizationResult;
import com.sfo.domain.Order;
import com.sfo.domain.Warehouse;
import com.sfo.dto.request.OptimizeRequest;
import com.sfo.dto.request.SimulateRequest;
import com.sfo.dto.response.OptimizationResponse;
import com.sfo.repository.OptimizationResultRepository;
import com.sfo.repository.OrderRepository;
import com.sfo.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Core Optimization Service.
 *
 * Orchestrates:
 *  1. Order selection via 2D Knapsack DP
 *  2. Route optimization via Held-Karp TSP (≤15 stops) or NN+2-Opt (>15 stops)
 *  3. OSRM road polyline fetch
 *  4. Metrics calculation (fuel, profit, utilization, ETA)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OptimizationService {

    @Value("${optimization.tsp.max-stops-for-exact:15}")
    private int maxStopsForExact;

    @Value("${optimization.tsp.max-iterations-2opt:1000}")
    private int maxIterations2Opt;

    private final OrderRepository orderRepository;
    private final WarehouseRepository warehouseRepository;
    private final OptimizationResultRepository resultRepository;
    private final KnapsackAlgorithm knapsackAlgorithm;
    private final HeldKarpTSP heldKarpTSP;
    private final NearestNeighborTSP nearestNeighborTSP;
    private final DistanceCalculator distanceCalculator;
    private final OsrmService osrmService;

    /**
     * Main optimization entry point.
     */
    public OptimizationResponse optimize(OptimizeRequest request) {
        log.info("Starting optimization for warehouse={}, vehicle={}", 
                 request.getWarehouseId(), request.getVehicleId());

        // 1. Load warehouse
        Warehouse warehouse = warehouseRepository.findById(request.getWarehouseId())
                .orElseThrow(() -> new RuntimeException("Warehouse not found: " + request.getWarehouseId()));

        // 2. Load pending, geocoded orders
        List<Order> candidateOrders = orderRepository.findPendingGeocodedOrders(request.getWarehouseId());

        if (candidateOrders.isEmpty()) {
            log.warn("No pending geocoded orders for warehouse {}", request.getWarehouseId());
            return buildEmptyResponse(warehouse, request);
        }

        log.info("Found {} candidate orders for optimization", candidateOrders.size());

        // 3. Run 2D Knapsack order selection
        KnapsackAlgorithm.KnapsackResult knapsackResult = knapsackAlgorithm.solve(
                candidateOrders,
                request.getVehicleMaxWeightKg(),
                request.getVehicleMaxVolumeCbm(),
                1.0
        );

        List<Order> selectedOrders = knapsackResult.getSelectedOrders();

        if (selectedOrders.isEmpty()) {
            log.warn("Knapsack selected 0 orders");
            return buildEmptyResponse(warehouse, request);
        }

        // 4. Build distance matrix (warehouse at index 0)
        int n = selectedOrders.size() + 1; // +1 for warehouse
        double[] lats = new double[n];
        double[] lons = new double[n];

        lats[0] = warehouse.getLatitude();
        lons[0] = warehouse.getLongitude();

        for (int i = 0; i < selectedOrders.size(); i++) {
            lats[i + 1] = selectedOrders.get(i).getLatitude();
            lons[i + 1] = selectedOrders.get(i).getLongitude();
        }

        double[][] distMatrix = distanceCalculator.buildDistanceMatrix(lats, lons);

        // 5. Route optimization — exact or heuristic
        HeldKarpTSP.TspResult tspResult;
        String algorithmUsed;

        if (selectedOrders.size() <= maxStopsForExact) {
            log.info("Using Held-Karp TSP ({} stops ≤ {})", selectedOrders.size(), maxStopsForExact);
            tspResult = heldKarpTSP.solve(distMatrix);
            algorithmUsed = "HELD_KARP";
        } else {
            log.info("Using Nearest Neighbor + 2-Opt ({} stops > {})", selectedOrders.size(), maxStopsForExact);
            tspResult = nearestNeighborTSP.solve(distMatrix, maxIterations2Opt);
            algorithmUsed = "NEAREST_NEIGHBOR_2OPT";
        }

        // 6. Build ordered coordinates for OSRM
        List<double[]> orderedCoords = new ArrayList<>();
        orderedCoords.add(new double[]{warehouse.getLatitude(), warehouse.getLongitude()});

        List<Order> orderedDeliveries = new ArrayList<>();
        List<Integer> visitSeq = tspResult.getVisitSequence();

        for (int idx : visitSeq) {
            if (idx == 0) continue; // skip warehouse (added above)
            orderedCoords.add(new double[]{lats[idx], lons[idx]});
            orderedDeliveries.add(selectedOrders.get(idx - 1));
        }
        orderedCoords.add(new double[]{warehouse.getLatitude(), warehouse.getLongitude()}); // return

        // 7. Fetch OSRM road polyline
        OsrmService.OsrmRouteResult osrmResult = osrmService.getRoute(orderedCoords);

        // 8. Build route stops with ETA
        List<OptimizationResult.RouteStop> routeStops = buildRouteStops(
                orderedDeliveries, distMatrix, visitSeq, warehouse, request);

        // 9. Calculate metrics
        double totalWeightKg = knapsackResult.getTotalWeightKg();
        double totalVolumeCbm = knapsackResult.getTotalVolumeCbm();
        double fuelLiters = osrmResult.getTotalDistanceKm() / request.getFuelEfficiencyKmPerLiter();
        double fuelCost = fuelLiters * request.getFuelPricePerLiter();
        double totalValue = knapsackResult.getTotalValue();
        double penaltySaved = knapsackResult.getTotalPenaltySaved();
        double profit = totalValue - fuelCost;

        // 10. Persist result
        OptimizationResult result = OptimizationResult.builder()
                .warehouseId(request.getWarehouseId())
                .vehicleId(request.getVehicleId())
                .driverId(request.getDriverId())
                .algorithmUsed(algorithmUsed)
                .selectionAlgorithm("KNAPSACK_2D")
                .vehicleMaxWeightKg(request.getVehicleMaxWeightKg())
                .vehicleMaxVolumeCbm(request.getVehicleMaxVolumeCbm())
                .fuelPricePerLiter(request.getFuelPricePerLiter())
                .fuelEfficiencyKmPerLiter(request.getFuelEfficiencyKmPerLiter())
                .shiftDurationMinutes(request.getShiftDurationMinutes())
                .selectedOrderIds(selectedOrders.stream().map(Order::getId).collect(Collectors.toList()))
                .rejectedOrderIds(knapsackResult.getRejectedOrders().stream().map(Order::getId).collect(Collectors.toList()))
                .visitSequence(tspResult.getVisitSequence())
                .routeStops(routeStops)
                .routeCoordinates(osrmResult.getRouteCoordinates())
                .totalDistanceKm(osrmResult.getTotalDistanceKm())
                .totalDurationMinutes(osrmResult.getTotalDurationMinutes())
                .totalWeightKg(totalWeightKg)
                .totalVolumeCbm(totalVolumeCbm)
                .weightUtilization((totalWeightKg / request.getVehicleMaxWeightKg()) * 100)
                .volumeUtilization((totalVolumeCbm / request.getVehicleMaxVolumeCbm()) * 100)
                .estimatedFuelLiters(fuelLiters)
                .estimatedFuelCost(fuelCost)
                .totalOrderValue(totalValue)
                .penaltySaved(penaltySaved)
                .estimatedProfit(profit)
                .stopCount(selectedOrders.size())
                .status("COMPLETED")
                .build();

        result = resultRepository.save(result);

        log.info("Optimization completed: id={}, selected={}, distance={}km, profit={}",
                result.getId(), selectedOrders.size(),
                String.format("%.2f", osrmResult.getTotalDistanceKm()),
                String.format("%.2f", profit));

        return mapToResponse(result, warehouse, selectedOrders,
                knapsackResult.getRejectedOrders(), orderedDeliveries, candidateOrders.size());
    }

    /**
     * Simulation — same as optimize but not persisted and with custom params.
     */
    public OptimizationResponse simulate(SimulateRequest request) {
        OptimizeRequest optReq = new OptimizeRequest();
        optReq.setWarehouseId(request.getWarehouseId());
        optReq.setVehicleId(request.getVehicleId());
        optReq.setVehicleMaxWeightKg(request.getVehicleMaxWeightKg());
        optReq.setVehicleMaxVolumeCbm(request.getVehicleMaxVolumeCbm());
        optReq.setFuelPricePerLiter(request.getFuelPricePerLiter());
        optReq.setFuelEfficiencyKmPerLiter(request.getFuelEfficiencyKmPerLiter());
        optReq.setShiftDurationMinutes(request.getShiftDurationMinutes());
        optReq.setDeliveryDate(request.getDeliveryDate());
        return optimize(optReq);
    }

    // ─────────────────────────────────────────────
    // Private helpers
    // ─────────────────────────────────────────────

    private List<OptimizationResult.RouteStop> buildRouteStops(
            List<Order> deliveries, double[][] distMatrix,
            List<Integer> visitSeq, Warehouse warehouse, OptimizeRequest request) {

        List<OptimizationResult.RouteStop> stops = new ArrayList<>();
        LocalDateTime eta = LocalDateTime.now().plusMinutes(30); // depart in 30 min
        double avgSpeedKmh = 40.0;

        for (int i = 0; i < deliveries.size(); i++) {
            Order order = deliveries.get(i);
            int fromIdx = (i == 0) ? 0 : visitSeq.get(i);
            int toIdx = visitSeq.get(i + 1);

            double dist = (fromIdx < distMatrix.length && toIdx < distMatrix.length)
                    ? distMatrix[fromIdx][toIdx] : 0;
            int travelMin = (int) (dist / avgSpeedKmh * 60);
            int stopMin = 10; // 10 min per delivery

            eta = eta.plusMinutes(travelMin + stopMin);

            stops.add(OptimizationResult.RouteStop.builder()
                    .sequence(i + 1)
                    .orderId(order.getId())
                    .customerName(order.getCustomerName())
                    .address(order.getDeliveryAddress())
                    .latitude(order.getLatitude())
                    .longitude(order.getLongitude())
                    .distanceFromPreviousKm(dist)
                    .etaMinutes(travelMin)
                    .estimatedArrival(eta)
                    .status("PENDING")
                    .build());
        }

        return stops;
    }

    private OptimizationResponse buildEmptyResponse(Warehouse warehouse, OptimizeRequest req) {
        return OptimizationResponse.builder()
                .status("COMPLETED")
                .totalOrders(0)
                .selectedOrders(0)
                .rejectedOrders(0)
                .selectedOrderIds(List.of())
                .rejectedOrderIds(List.of())
                .routeStops(List.of())
                .routeCoordinates(List.of())
                .totalDistanceKm(0.0)
                .totalDurationMinutes(0)
                .warehouseLatitude(warehouse.getLatitude())
                .warehouseLongitude(warehouse.getLongitude())
                .warehouseName(warehouse.getName())
                .warehouseAddress(warehouse.getAddress())
                .build();
    }

    private OptimizationResponse mapToResponse(OptimizationResult result, Warehouse warehouse,
                                                List<Order> selected, List<Order> rejected,
                                                List<Order> ordered, int totalCandidates) {
        List<OptimizationResponse.RouteStopDto> stopDtos = result.getRouteStops().stream()
                .map(stop -> {
                    Order order = selected.stream()
                            .filter(o -> o.getId().equals(stop.getOrderId()))
                            .findFirst().orElse(null);
                    return OptimizationResponse.RouteStopDto.builder()
                            .sequence(stop.getSequence())
                            .orderId(stop.getOrderId())
                            .orderNumber(order != null ? order.getOrderNumber() : "")
                            .customerName(stop.getCustomerName())
                            .customerPhone(order != null ? order.getCustomerPhone() : "")
                            .address(stop.getAddress())
                            .latitude(stop.getLatitude())
                            .longitude(stop.getLongitude())
                            .distanceFromPreviousKm(stop.getDistanceFromPreviousKm())
                            .etaMinutes(stop.getEtaMinutes())
                            .estimatedArrival(stop.getEstimatedArrival())
                            .weightKg(order != null ? order.getWeightKg() : 0)
                            .volumeCbm(order != null ? order.getVolumeCbm() : 0)
                            .orderValue(order != null ? order.getValueCurrency() : 0)
                            .penalty(order != null ? order.getMaxPenalty() : 0)
                            .status(stop.getStatus())
                            .isCod(order != null && Boolean.TRUE.equals(order.getIsCod()))
                            .codAmount(order != null ? order.getCodAmount() : 0)
                            .build();
                })
                .collect(Collectors.toList());

        return OptimizationResponse.builder()
                .id(result.getId())
                .warehouseId(result.getWarehouseId())
                .vehicleId(result.getVehicleId())
                .driverId(result.getDriverId())
                .algorithmUsed(result.getAlgorithmUsed())
                .selectionAlgorithm(result.getSelectionAlgorithm())
                .status(result.getStatus())
                .totalOrders(totalCandidates)
                .selectedOrders(selected.size())
                .rejectedOrders(rejected.size())
                .selectedOrderIds(result.getSelectedOrderIds())
                .rejectedOrderIds(result.getRejectedOrderIds())
                .routeStops(stopDtos)
                .routeCoordinates(result.getRouteCoordinates())
                .totalDistanceKm(result.getTotalDistanceKm())
                .totalDurationMinutes(result.getTotalDurationMinutes())
                .totalWeightKg(result.getTotalWeightKg())
                .totalVolumeCbm(result.getTotalVolumeCbm())
                .weightUtilizationPercent(result.getWeightUtilization())
                .volumeUtilizationPercent(result.getVolumeUtilization())
                .estimatedFuelLiters(result.getEstimatedFuelLiters())
                .estimatedFuelCost(result.getEstimatedFuelCost())
                .totalOrderValue(result.getTotalOrderValue())
                .penaltySaved(result.getPenaltySaved())
                .estimatedProfit(result.getEstimatedProfit())
                .warehouseLatitude(warehouse.getLatitude())
                .warehouseLongitude(warehouse.getLongitude())
                .warehouseName(warehouse.getName())
                .warehouseAddress(warehouse.getAddress())
                .createdAt(result.getCreatedAt())
                .build();
    }
}
