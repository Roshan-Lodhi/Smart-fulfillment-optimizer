package com.sfo.backend.dto;

import com.sfo.backend.model.VehicleStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class VehicleRequest {

    @NotBlank(message = "Vehicle registration number is required")
    private String vehicleNumber;

    @NotBlank(message = "Vehicle type is required")
    private String type;

    @NotNull(message = "Max weight (kg) is required")
    @Positive(message = "Max weight must be positive")
    private Double maxWeightKg;

    @NotNull(message = "Max volume (cbm) is required")
    @Positive(message = "Max volume must be positive")
    private Double maxVolumeCbm;

    private String driverId;

    private String warehouseId;

    private VehicleStatus status = VehicleStatus.IDLE;
}
