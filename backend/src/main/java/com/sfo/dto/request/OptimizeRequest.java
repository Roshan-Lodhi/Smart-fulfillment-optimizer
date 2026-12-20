package com.sfo.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

@Data
public class OptimizeRequest {

    @NotBlank(message = "Warehouse ID is required")
    private String warehouseId;

    @NotBlank(message = "Vehicle ID is required")
    private String vehicleId;

    private String driverId;

    @NotNull @Positive
    private Double vehicleMaxWeightKg;

    @NotNull @Positive
    private Double vehicleMaxVolumeCbm;

    // Fuel cost calculation
    @NotNull @Positive
    private Double fuelPricePerLiter;

    @NotNull @Positive
    private Double fuelEfficiencyKmPerLiter;

    // Shift duration (minutes)
    private Integer shiftDurationMinutes = 480; // default 8 hours

    // Date filter (only optimize orders for this date)
    private String deliveryDate; // YYYY-MM-DD format

    // Optional: force specific order IDs
    private java.util.List<String> forcedOrderIds;
}
