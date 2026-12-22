package com.sfo.backend.dto;

import com.sfo.backend.model.OptimizationKpis;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SimulationComparisonResponse {
    private String warehouseId;
    private String vehicleId;
    private String baselineAlgorithm;
    private String simulatedAlgorithm;
    private double baselineMaxWeightKg;
    private double baselineMaxVolumeCbm;
    private double simulatedMaxWeightKg;
    private double simulatedMaxVolumeCbm;
    private OptimizationKpis baselineKpis;
    private OptimizationKpis simulatedKpis;
    private SimulationDeltaDto deltas;
    private List<OrderedStopDto> baselineStops;
    private List<OrderedStopDto> simulatedStops;
}
