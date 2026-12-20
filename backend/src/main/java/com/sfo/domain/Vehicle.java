package com.sfo.domain;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "vehicles")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Vehicle {

    @Id
    private String id;

    private String registrationNumber;
    private String make;
    private String model;
    private Integer year;
    private String type;          // TRUCK, VAN, MINI_TRUCK, BIKE

    // Capacity
    private Double maxWeightKg;
    private Double maxVolumeCbm;
    private Double maxLoadLength;
    private Double maxLoadWidth;
    private Double maxLoadHeight;

    // Engine & Fuel
    private String fuelType;      // DIESEL, PETROL, CNG, ELECTRIC
    private Double fuelTankCapacityLiters;
    private Double fuelEfficiencyKmPerLiter;

    // Assignment
    private String assignedDriverId;
    private String assignedWarehouseId;
    private String status;        // AVAILABLE, ON_TRIP, MAINTENANCE, INACTIVE

    // GPS
    private Double currentLatitude;
    private Double currentLongitude;
    private Boolean gpsEnabled;

    // Documents
    private String insurancePolicyNumber;
    private LocalDateTime insuranceExpiry;
    private String rcNumber;
    private LocalDateTime fitnessExpiry;

    // Maintenance
    private LocalDateTime lastServiceDate;
    private LocalDateTime nextServiceDate;
    private Double totalKmRun;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
