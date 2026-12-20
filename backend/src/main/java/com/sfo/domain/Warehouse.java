package com.sfo.domain;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "warehouses")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Warehouse {

    @Id
    private String id;

    private String name;
    private String code;

    // Location
    private String address;
    private String city;
    private String state;
    private String pincode;
    private String country;
    private Double latitude;
    private Double longitude;

    // Capacity
    private Double totalCapacityKg;
    private Double totalCapacityCbm;
    private Double usedCapacityKg;
    private Double usedCapacityCbm;

    // Manager
    private String managerId;
    private String managerName;
    private String managerPhone;
    private String managerEmail;

    // Operating Hours
    private String operatingHoursStart; // HH:MM
    private String operatingHoursEnd;   // HH:MM
    private List<String> operatingDays; // MON, TUE, WED, etc.

    // Status & Config
    private String status; // ACTIVE, INACTIVE, UNDER_MAINTENANCE
    private String imageUrl;

    // Fuel Price for cost calculation
    private Double fuelPricePerLiter;
    private Double fuelEfficiencyKmPerLiter;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
