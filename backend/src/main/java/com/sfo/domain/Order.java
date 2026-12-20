package com.sfo.domain;

import lombok.*;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;
import java.util.List;

@Document(collection = "orders")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Order {

    @Id
    private String id;

    @Indexed(unique = true)
    private String orderNumber;

    private String customerId;
    private String customerName;
    private String customerPhone;
    private String customerEmail;

    // Delivery Address
    private String deliveryAddress;
    private String city;
    private String state;
    private String pincode;
    private String country;

    // Geocoded Coordinates
    private Double latitude;
    private Double longitude;
    private Boolean geocoded;
    private String geocodingStatus; // PENDING, SUCCESS, FAILED, MANUAL

    // Order Dimensions
    private Double weightKg;
    private Double volumeCbm;        // cubic meters
    private Double valueCurrency;    // monetary value

    // Delivery Details
    private String priority;         // LOW, MEDIUM, HIGH, URGENT
    private Boolean isCod;           // Cash on Delivery
    private Double codAmount;
    private LocalDateTime expectedDelivery;
    private String deliveryTimeWindowStart; // HH:MM
    private String deliveryTimeWindowEnd;   // HH:MM

    // Penalty
    private Double penaltyPerHour;
    private Double maxPenalty;

    // Status
    private String status; // PENDING, ASSIGNED, IN_TRANSIT, DELIVERED, REJECTED, CANCELLED

    // Assignment
    private String warehouseId;
    private String assignedRouteId;
    private Integer routeSequence;

    // Proof of Delivery
    private String podPhotoUrl;
    private String podSignatureUrl;
    private String podOtp;
    private LocalDateTime deliveredAt;
    private String deliveryNotes;

    // Distance & ETA (filled after optimization)
    private Double distanceKm;
    private Integer etaMinutes;

    // Special Instructions
    private String specialInstructions;
    private List<String> tags;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;

    private String createdBy;
}
