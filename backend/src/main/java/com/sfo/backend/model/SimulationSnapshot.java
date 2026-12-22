package com.sfo.backend.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "simulation_snapshots")
public class SimulationSnapshot {

    @Id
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

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();
}
