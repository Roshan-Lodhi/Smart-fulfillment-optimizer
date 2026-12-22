package com.sfo.backend.service;

import com.sfo.backend.dto.OptimizationRunResponse;
import com.sfo.backend.dto.OptimizeRunRequest;
import com.sfo.backend.dto.OrderedStopDto;
import com.sfo.backend.exception.ResourceNotFoundException;
import com.sfo.backend.model.OptimizationRun;
import com.sfo.backend.model.Order;
import com.sfo.backend.model.OrderStatus;
import com.sfo.backend.model.Role;
import com.sfo.backend.model.RunStatus;
import com.sfo.backend.model.User;
import com.sfo.backend.model.Vehicle;
import com.sfo.backend.model.VehicleStatus;
import com.sfo.backend.model.Warehouse;
import com.sfo.backend.repository.OptimizationRunRepository;
import com.sfo.backend.repository.OrderRepository;
import com.sfo.backend.repository.UserRepository;
import com.sfo.backend.repository.VehicleRepository;
import com.sfo.backend.repository.WarehouseRepository;
import com.sfo.backend.security.CustomUserDetails;
import com.sfo.backend.service.optimization.DpOptimizationEngine;
import com.sfo.backend.service.optimization.DpOptimizationEngine.OptimizationEngineOutput;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OptimizationRunService {

    private static final double DEFAULT_FUEL_EFFICIENCY_KM_PER_LITRE = 11.0;

    private final WarehouseRepository warehouseRepository;
    private final VehicleRepository vehicleRepository;
    private final OrderRepository orderRepository;
    private final OptimizationRunRepository optimizationRunRepository;
    private final UserRepository userRepository;
    private final DpOptimizationEngine dpOptimizationEngine;

    public OptimizationRunResponse runOptimization(OptimizeRunRequest request, Authentication authentication) {
        Warehouse warehouse = warehouseRepository.findById(request.getWarehouseId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id: " + request.getWarehouseId()));

        Vehicle vehicle = vehicleRepository.findById(request.getVehicleId().trim())
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found with id: " + request.getVehicleId()));

        List<Order> candidateOrders = resolveCandidateOrders(request.getOrderIds());

        double fuelPrice = request.getFuelPricePerLitre() != null ? request.getFuelPricePerLitre() : 96.0;
        double penaltyMultiplier = request.getPenaltyMultiplier() != null ? request.getPenaltyMultiplier() : 1.0;

        OptimizationEngineOutput output = dpOptimizationEngine.optimize(
                warehouse.getLocation(),
                vehicle.getMaxWeightKg() != null ? vehicle.getMaxWeightKg() : 0.0,
                vehicle.getMaxVolumeCbm() != null ? vehicle.getMaxVolumeCbm() : 0.0,
                candidateOrders,
                fuelPrice,
                DEFAULT_FUEL_EFFICIENCY_KM_PER_LITRE,
                penaltyMultiplier
        );

        RunStatus runStatus = RunStatus.PLANNED;
        if (request.isCommitDispatch() && !output.orderedStops().isEmpty()) {
            commitDispatchUpdates(candidateOrders, output.orderedStops(), vehicle);
            runStatus = RunStatus.DISPATCHED;
        }

        String createdBy = authentication != null ? authentication.getName() : "system";

        OptimizationRun savedRun = optimizationRunRepository.save(OptimizationRun.builder()
                .warehouseId(warehouse.getId())
                .vehicleId(vehicle.getId())
                .driverId(vehicle.getDriverId())
                .algorithmUsed(output.algorithmUsed())
                .executionTimeMs(output.executionTimeMs())
                .orderedStops(output.orderedStops())
                .rejectedOrders(output.rejectedOrders())
                .rejectedOrderIds(output.rejectedOrderIds())
                .kpis(output.kpis())
                .status(runStatus)
                .createdBy(createdBy)
                .createdAt(Instant.now())
                .build());

        return OptimizationRunResponse.from(savedRun);
    }

    public List<OptimizationRunResponse> getRuns(Authentication authentication) {
        User currentUser = resolveCurrentUser(authentication);
        List<OptimizationRun> runs = currentUser.getRole() == Role.DRIVER
                ? optimizationRunRepository.findByDriverIdOrderByCreatedAtDesc(currentUser.getId())
                : optimizationRunRepository.findAllByOrderByCreatedAtDesc();

        return runs.stream().map(OptimizationRunResponse::from).toList();
    }

    public OptimizationRunResponse getRunById(String id, Authentication authentication) {
        User currentUser = resolveCurrentUser(authentication);
        OptimizationRun run = optimizationRunRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Optimization run not found with id: " + id));

        if (currentUser.getRole() == Role.DRIVER
                && (run.getDriverId() == null || !run.getDriverId().equals(currentUser.getId()))) {
            throw new AccessDeniedException("Drivers may only view optimization runs assigned to them");
        }

        return OptimizationRunResponse.from(run);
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

    private void commitDispatchUpdates(
            List<Order> candidateOrders,
            List<OrderedStopDto> packedStops,
            Vehicle vehicle
    ) {
        Map<String, Order> byId = candidateOrders.stream()
                .collect(Collectors.toMap(Order::getId, Function.identity()));

        boolean hasDriver = vehicle.getDriverId() != null && !vehicle.getDriverId().isBlank();
        OrderStatus targetStatus = hasDriver ? OrderStatus.OUT_FOR_DELIVERY : OrderStatus.PACKED;

        List<Order> updatedOrders = packedStops.stream()
                .map(stop -> byId.get(stop.getOrderId()))
                .filter(order -> order != null)
                .peek(order -> {
                    order.setAssignedVehicleId(vehicle.getId());
                    order.setAssignedDriverId(vehicle.getDriverId());
                    order.setStatus(targetStatus);
                })
                .toList();

        orderRepository.saveAll(updatedOrders);

        vehicle.setStatus(VehicleStatus.ON_ROUTE);
        vehicleRepository.save(vehicle);
    }

    private User resolveCurrentUser(Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails details) {
            return details.getUser();
        }
        String email = authentication != null ? authentication.getName() : "";
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Authenticated user not found"));
    }
}
