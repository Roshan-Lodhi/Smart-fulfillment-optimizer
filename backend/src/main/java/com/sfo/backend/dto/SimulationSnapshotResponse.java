package com.sfo.backend.dto;

import com.sfo.backend.model.OptimizationKpis;
import com.sfo.backend.model.SimulationSnapshot;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SimulationSnapshotResponse {
    private String id;
    private String name;
    private String warehouseId;
    private String vehicleId;
    private double weightDeltaPct;
    private double volumeDeltaPct;
    private double fuelPricePerLitre;
    private double penaltyMultiplier;
    private OptimizationKpis baselineKpis;
    private OptimizationKpis simulatedKpis;
    private String createdBy;
    private Instant createdAt;

    public static SimulationSnapshotResponse from(SimulationSnapshot snap) {
        return SimulationSnapshotResponse.builder()
                .id(snap.getId())
                .name(snap.getName())
                .warehouseId(snap.getWarehouseId())
                .vehicleId(snap.getVehicleId())
                .weightDeltaPct(snap.getWeightDeltaPct())
                .volumeDeltaPct(snap.getVolumeDeltaPct())
                .fuelPricePerLitre(snap.getFuelPricePerLitre())
                .penaltyMultiplier(snap.getPenaltyMultiplier())
                .baselineKpis(snap.getBaselineKpis())
                .simulatedKpis(snap.getSimulatedKpis())
                .createdBy(snap.getCreatedBy())
                .createdAt(snap.getCreatedAt())
                .build();
    }
}
