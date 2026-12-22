package com.sfo.backend.dto;

import com.sfo.backend.model.Vehicle;
import com.sfo.backend.model.VehicleStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VehicleResponse {
    private String id;
    private String vehicleNumber;
    private String type;
    private Double maxWeightKg;
    private Double maxVolumeCbm;
    private String driverId;
    private String warehouseId;
    private VehicleStatus status;
    private Instant createdAt;

    public static VehicleResponse from(Vehicle vehicle) {
        return VehicleResponse.builder()
                .id(vehicle.getId())
                .vehicleNumber(vehicle.getVehicleNumber())
                .type(vehicle.getType())
                .maxWeightKg(vehicle.getMaxWeightKg())
                .maxVolumeCbm(vehicle.getMaxVolumeCbm())
                .driverId(vehicle.getDriverId())
                .warehouseId(vehicle.getWarehouseId())
                .status(vehicle.getStatus())
                .createdAt(vehicle.getCreatedAt())
                .build();
    }
}
