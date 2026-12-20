package com.sfo.domain;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Document(collection = "driver_locations")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DriverLocation {

    @Id
    private String id;

    @Indexed
    private String driverId;

    @Indexed
    private String optimizationResultId;

    private Double latitude;
    private Double longitude;
    private Double speedKmh;
    private Double heading;   // degrees
    private String accuracy;

    private LocalDateTime recordedAt;
}
