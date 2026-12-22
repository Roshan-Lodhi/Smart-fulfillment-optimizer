package com.sfo.backend.dto;

import com.sfo.backend.model.Warehouse;
import com.sfo.backend.model.WarehouseStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WarehouseResponse {
    private String id;
    private String name;
    private String city;
    private String address;
    private Double latitude;
    private Double longitude;
    private String managerId;
    private Double capacity;
    private WarehouseStatus status;
    private Instant createdAt;

    public static WarehouseResponse from(Warehouse warehouse) {
        Double lat = warehouse.getLocation() != null ? warehouse.getLocation().getY() : null;
        Double lng = warehouse.getLocation() != null ? warehouse.getLocation().getX() : null;
        return WarehouseResponse.builder()
                .id(warehouse.getId())
                .name(warehouse.getName())
                .city(warehouse.getCity())
                .address(warehouse.getAddress())
                .latitude(lat)
                .longitude(lng)
                .managerId(warehouse.getManagerId())
                .capacity(warehouse.getCapacity())
                .status(warehouse.getStatus())
                .createdAt(warehouse.getCreatedAt())
                .build();
    }
}
