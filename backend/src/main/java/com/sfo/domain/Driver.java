package com.sfo.domain;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Document(collection = "drivers")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Driver {

    @Id
    private String id;

    private String employeeId;
    private String firstName;
    private String lastName;
    private String phone;
    private String email;
    private String profileImageUrl;

    // License
    private String licenseNumber;
    private String licenseType;    // LMV, HMV, etc.
    private LocalDate licenseExpiry;

    // Assignment
    private String assignedVehicleId;
    private String assignedWarehouseId;
    private String status;  // AVAILABLE, ON_TRIP, OFF_DUTY, LEAVE

    // Location (live)
    private Double currentLatitude;
    private Double currentLongitude;
    private LocalDateTime lastLocationUpdate;

    // Performance
    private Integer totalTrips;
    private Integer successfulDeliveries;
    private Double averageRating;
    private Double totalDistanceKm;

    // Attendance
    private Boolean presentToday;
    private LocalDateTime checkInTime;
    private LocalDateTime checkOutTime;

    // Salary
    private Double baseSalary;
    private Double perKmAllowance;
    private Double perDeliveryBonus;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
