package com.sfo.backend.service;

import com.sfo.backend.dto.SaveSnapshotRequest;
import com.sfo.backend.dto.SimulationComparisonResponse;
import com.sfo.backend.dto.SimulationDeltaDto;
import com.sfo.backend.dto.SimulationRunRequest;
import com.sfo.backend.dto.SimulationSnapshotResponse;
import com.sfo.backend.exception.ResourceNotFoundException;
import com.sfo.backend.model.OptimizationKpis;
import com.sfo.backend.model.Order;
import com.sfo.backend.model.OrderStatus;
import com.sfo.backend.model.SimulationSnapshot;
import com.sfo.backend.model.Vehicle;
import com.sfo.backend.model.Warehouse;
import com.sfo.backend.repository.OrderRepository;
import com.sfo.backend.repository.SimulationSnapshotRepository;
import com.sfo.backend.repository.VehicleRepository;
import com.sfo.backend.repository.WarehouseRepository;
import com.sfo.backend.service.optimization.DpOptimizationEngine;
import com.sfo.backend.service.optimization.DpOptimizationEngine.OptimizationEngineOutput;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SimulationService {

    private static final double BASELINE_FUEL_PRICE = 96.0;
    private static final double BASELINE_PENALTY_MULT = 1.0;
    private static final double DEFAULT_FUEL_EFFICIENCY = 11.0;

    private final WarehouseRepository warehouseRepository;
    private final VehicleRepository vehicleRepository;
    private final OrderRepository orderRepository;
    private final SimulationSnapshotRepository snapshotRepository;
    private final DpOptimizationEngine dpOptimizationEngine;

    public SimulationComparisonResponse runSimulation(SimulationRunRequest request) {
        Warehouse warehouse = warehouseRepository.findById(request.getWarehouseId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id: " + request.getWarehouseId()));

        Vehicle vehicle = vehicleRepository.findById(request.getVehicleId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found with id: " + request.getVehicleId()));

        List<Order> candidateOrders = resolveCandidateOrders(request.getOrderIds());

        double baseW = vehicle.getMaxWeightKg() != null ? vehicle.getMaxWeightKg() : 0.0;
        double baseV = vehicle.getMaxVolumeCbm() != null ? vehicle.getMaxVolumeCbm() : 0.0;

        double weightDelta = request.getWeightDeltaPct() != null ? request.getWeightDeltaPct() : 0.0;
        double volumeDelta = request.getVolumeDeltaPct() != null ? request.getVolumeDeltaPct() : 0.0;
        double fuelPrice = request.getFuelPricePerLitre() != null ? request.getFuelPricePerLitre() : BASELINE_FUEL_PRICE;
        double penaltyMult = request.getPenaltyMultiplier() != null ? request.getPenaltyMultiplier() : BASELINE_PENALTY_MULT;

        double simW = Math.max(0.0, Math.round(baseW * (1.0 + weightDelta / 100.0)));
        double simV = Math.max(0.0, round2(baseV * (1.0 + volumeDelta / 100.0)));

        OptimizationEngineOutput baseline = dpOptimizationEngine.optimize(
                warehouse.getLocation(),
                baseW,
                baseV,
                candidateOrders,
                BASELINE_FUEL_PRICE,
                DEFAULT_FUEL_EFFICIENCY,
                BASELINE_PENALTY_MULT
        );

        OptimizationEngineOutput simulated = dpOptimizationEngine.optimize(
                warehouse.getLocation(),
                simW,
                simV,
                candidateOrders,
                fuelPrice,
                DEFAULT_FUEL_EFFICIENCY,
                penaltyMult
        );

        OptimizationKpis bKpis = baseline.kpis();
        OptimizationKpis sKpis = simulated.kpis();

        SimulationDeltaDto deltas = SimulationDeltaDto.builder()
                .profitDelta(round1(sKpis.getProfit() - bKpis.getProfit()))
                .penaltySavedDelta(round1(sKpis.getPenaltySaved() - bKpis.getPenaltySaved()))
                .distanceKmDelta(round1(sKpis.getDistanceKm() - bKpis.getDistanceKm()))
                .fuelCostDelta(round1(sKpis.getFuelCost() - bKpis.getFuelCost()))
                .weightUtilPctDelta(round1(sKpis.getWeightUtilPct() - bKpis.getWeightUtilPct()))
                .volumeUtilPctDelta(round1(sKpis.getVolumeUtilPct() - bKpis.getVolumeUtilPct()))
                .packedCountDelta(sKpis.getPackedCount() - bKpis.getPackedCount())
                .build();

        return SimulationComparisonResponse.builder()
                .warehouseId(warehouse.getId())
                .vehicleId(vehicle.getId())
                .baselineAlgorithm(baseline.algorithmUsed())
                .simulatedAlgorithm(simulated.algorithmUsed())
                .baselineMaxWeightKg(baseW)
                .baselineMaxVolumeCbm(baseV)
                .simulatedMaxWeightKg(simW)
                .simulatedMaxVolumeCbm(simV)
                .baselineKpis(bKpis)
                .simulatedKpis(sKpis)
                .deltas(deltas)
                .baselineStops(baseline.orderedStops())
                .simulatedStops(simulated.orderedStops())
                .build();
    }

    public SimulationSnapshotResponse saveSnapshot(SaveSnapshotRequest request, Authentication authentication) {
        OptimizationKpis baselineKpis = request.getBaselineKpis();
        OptimizationKpis simulatedKpis = request.getSimulatedKpis();

        if (baselineKpis == null || simulatedKpis == null) {
            SimulationRunRequest simReq = new SimulationRunRequest(
                    request.getWarehouseId(),
                    request.getVehicleId(),
                    null,
                    request.getWeightDeltaPct(),
                    request.getVolumeDeltaPct(),
                    request.getFuelPricePerLitre(),
                    request.getPenaltyMultiplier()
            );
            SimulationComparisonResponse computed = runSimulation(simReq);
            if (baselineKpis == null) {
                baselineKpis = computed.getBaselineKpis();
            }
            if (simulatedKpis == null) {
                simulatedKpis = computed.getSimulatedKpis();
            }
        }

        String createdBy = authentication != null ? authentication.getName() : "system";

        SimulationSnapshot saved = snapshotRepository.save(SimulationSnapshot.builder()
                .name(request.getName().trim())
                .warehouseId(request.getWarehouseId().trim())
                .vehicleId(request.getVehicleId().trim())
                .weightDeltaPct(request.getWeightDeltaPct())
                .volumeDeltaPct(request.getVolumeDeltaPct())
                .fuelPricePerLitre(request.getFuelPricePerLitre())
                .penaltyMultiplier(request.getPenaltyMultiplier())
                .baselineKpis(baselineKpis)
                .simulatedKpis(simulatedKpis)
                .createdBy(createdBy)
                .createdAt(Instant.now())
                .build());

        return SimulationSnapshotResponse.from(saved);
    }

    public List<SimulationSnapshotResponse> getAllSnapshots() {
        return snapshotRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(SimulationSnapshotResponse::from)
                .toList();
    }

    public void deleteSnapshot(String id) {
        if (!snapshotRepository.existsById(id)) {
            throw new ResourceNotFoundException("Simulation snapshot not found with id: " + id);
        }
        snapshotRepository.deleteById(id);
    }

    private List<Order> resolveCandidateOrders(List<String> orderIds) {
        if (orderIds == null || orderIds.isEmpty()) {
            return orderRepository.findByStatus(OrderStatus.PENDING);
        }
        List<Order> found = orderRepository.findAllById(orderIds);
        if (found.size() != Set.copyOf(orderIds).size()) {
            Set<String> foundIds = found.stream().map(Order::getId).collect(Collectors.toSet());
            String missingId = orderIds.stream()
                    .filter(id -> !foundIds.contains(id))
                    .findFirst()
                    .orElse("unknown");
            throw new ResourceNotFoundException("Order not found with id: " + missingId);
        }
        return found;
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }

    private double round2(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
