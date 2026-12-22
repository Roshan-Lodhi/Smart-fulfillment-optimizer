package com.sfo.backend.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "vehicles")
public class Vehicle {

    @Id
    private String id;

    @Indexed(name = "idx_vehicle_number_unique", unique = true, sparse = true)
    private String vehicleNumber;

    private String type;

    private Double maxWeightKg;

    private Double maxVolumeCbm;

    private String driverId;

    private String warehouseId;

    @Builder.Default
    private VehicleStatus status = VehicleStatus.IDLE;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();
}
