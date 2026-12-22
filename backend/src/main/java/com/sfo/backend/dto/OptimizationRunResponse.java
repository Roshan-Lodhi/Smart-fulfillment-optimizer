package com.sfo.backend.dto;

import com.sfo.backend.model.OptimizationKpis;
import com.sfo.backend.model.OptimizationRun;
import com.sfo.backend.model.RunStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OptimizationRunResponse {
    private String id;
    private String warehouseId;
    private String vehicleId;
    private String driverId;
    private String algorithmUsed;
    private double executionTimeMs;
    private List<OrderedStopDto> orderedStops;
    private List<RejectedOrderDto> rejectedOrders;
    private List<String> rejectedOrderIds;
    private OptimizationKpis kpis;
    private RunStatus status;
    private String createdBy;
    private Instant createdAt;

    public static OptimizationRunResponse from(OptimizationRun run) {
        return OptimizationRunResponse.builder()
                .id(run.getId())
                .warehouseId(run.getWarehouseId())
                .vehicleId(run.getVehicleId())
                .driverId(run.getDriverId())
                .algorithmUsed(run.getAlgorithmUsed())
                .executionTimeMs(run.getExecutionTimeMs())
                .orderedStops(run.getOrderedStops())
                .rejectedOrders(run.getRejectedOrders())
                .rejectedOrderIds(run.getRejectedOrderIds())
                .kpis(run.getKpis())
                .status(run.getStatus())
                .createdBy(run.getCreatedBy())
                .createdAt(run.getCreatedAt())
                .build();
    }
}
