package com.sfo.backend.dto;

import com.sfo.backend.model.OptimizationKpis;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SaveSnapshotRequest {

    @NotBlank(message = "Snapshot name is required")
    private String name;

    @NotBlank(message = "warehouseId is required")
    private String warehouseId;

    @NotBlank(message = "vehicleId is required")
    private String vehicleId;

    private double weightDeltaPct;

    private double volumeDeltaPct;

    @Positive(message = "fuelPricePerLitre must be positive")
    private double fuelPricePerLitre = 96.0;

    @Positive(message = "penaltyMultiplier must be positive")
    private double penaltyMultiplier = 1.0;

    // Optional: if omitted, server computes baseline & simulated KPIs automatically
    private OptimizationKpis baselineKpis;

    private OptimizationKpis simulatedKpis;
}
