package com.sfo.backend.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OptimizationKpis {
    private double profit;
    private double totalValue;
    private double penaltySaved;
    private double distanceKm;
    private double fuelCost;
    private double weightUtilPct;
    private double volumeUtilPct;
    private int estimatedDurationMins;
    private int packedCount;
    private int rejectedCount;
}
