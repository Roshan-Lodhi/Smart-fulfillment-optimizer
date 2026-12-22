package com.sfo.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SimulationDeltaDto {
    private double profitDelta;
    private double penaltySavedDelta;
    private double distanceKmDelta;
    private double fuelCostDelta;
    private double weightUtilPctDelta;
    private double volumeUtilPctDelta;
    private int packedCountDelta;
}
