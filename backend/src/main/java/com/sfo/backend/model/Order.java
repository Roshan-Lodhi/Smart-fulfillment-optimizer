package com.sfo.backend.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexType;
import org.springframework.data.mongodb.core.index.GeoSpatialIndexed;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "orders")
public class Order {

    @Id
    private String id;

    @Indexed(name = "idx_tracking_code_unique", unique = true, sparse = true)
    private String trackingCode;

    private String customerName;

    private String customerEmail;

    private String address;

    @GeoSpatialIndexed(type = GeoSpatialIndexType.GEO_2DSPHERE)
    private GeoJsonPoint location;

    private Double weight;

    private Double volume;

    private Double value;

    private Double penalty;

    private String dueBy;

    @Builder.Default
    private OrderStatus status = OrderStatus.PENDING;

    private String assignedVehicleId;

    private String assignedDriverId;

    private String otp;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();
}
