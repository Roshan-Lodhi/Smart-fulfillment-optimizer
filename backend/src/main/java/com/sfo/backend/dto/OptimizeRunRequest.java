package com.sfo.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class OptimizeRunRequest {

    @NotBlank(message = "warehouseId is required")
    private String warehouseId;

    @NotBlank(message = "vehicleId is required")
    private String vehicleId;

    // Optional: defaults to all PENDING orders if null or empty
    private List<String> orderIds;

    @Positive(message = "fuelPricePerLitre must be positive")
    private Double fuelPricePerLitre = 96.0;

    @Positive(message = "penaltyMultiplier must be positive")
    private Double penaltyMultiplier = 1.0;

    private boolean commitDispatch;
}
