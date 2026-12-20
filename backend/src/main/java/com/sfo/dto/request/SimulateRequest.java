package com.sfo.dto.request;

import lombok.Data;

@Data
public class SimulateRequest {

    private String warehouseId;
    private String vehicleId;

    // Parameters to simulate
    private Double vehicleMaxWeightKg;
    private Double vehicleMaxVolumeCbm;
    private Double fuelPricePerLiter;
    private Double fuelEfficiencyKmPerLiter;
    private Integer shiftDurationMinutes;
    private Double penaltyMultiplier; // 1.0 = no change, 2.0 = double penalty

    // Optional: use an existing optimization ID as base
    private String baseOptimizationId;

    private String deliveryDate;
}
