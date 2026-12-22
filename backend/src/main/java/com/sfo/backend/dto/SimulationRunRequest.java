package com.sfo.backend.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SimulationRunRequest {

    @NotBlank(message = "warehouseId is required")
    private String warehouseId;

    @NotBlank(message = "vehicleId is required")
    private String vehicleId;

    private List<String> orderIds;

    @DecimalMin(value = "-50.0", message = "weightDeltaPct must be >= -50")
    @DecimalMax(value = "200.0", message = "weightDeltaPct must be <= 200")
    private Double weightDeltaPct = 0.0;

    @DecimalMin(value = "-50.0", message = "volumeDeltaPct must be >= -50")
    @DecimalMax(value = "200.0", message = "volumeDeltaPct must be <= 200")
    private Double volumeDeltaPct = 0.0;

    @Positive(message = "fuelPricePerLitre must be positive")
    private Double fuelPricePerLitre = 96.0;

    @DecimalMin(value = "0.1", message = "penaltyMultiplier must be >= 0.1")
    @DecimalMax(value = "5.0", message = "penaltyMultiplier must be <= 5.0")
    private Double penaltyMultiplier = 1.0;
}
