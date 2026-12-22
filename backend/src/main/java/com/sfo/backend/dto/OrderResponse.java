package com.sfo.backend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.sfo.backend.model.Order;
import com.sfo.backend.model.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class OrderResponse {
    private String id;
    private String trackingCode;
    private String customerName;
    private String customerEmail;
    private String address;
    private Double latitude;
    private Double longitude;
    private Double weight;
    private Double volume;
    private Double value;
    private Double penalty;
    private String dueBy;
    private OrderStatus status;
    private String assignedVehicleId;
    private String assignedDriverId;
    private String otp;
    private Instant createdAt;

    public static OrderResponse from(Order order) {
        return from(order, true);
    }

    public static OrderResponse from(Order order, boolean includeOtp) {
        Double lat = order.getLocation() != null ? order.getLocation().getY() : null;
        Double lng = order.getLocation() != null ? order.getLocation().getX() : null;
        return OrderResponse.builder()
                .id(order.getId())
                .trackingCode(order.getTrackingCode())
                .customerName(order.getCustomerName())
                .customerEmail(order.getCustomerEmail())
                .address(order.getAddress())
                .latitude(lat)
                .longitude(lng)
                .weight(order.getWeight())
                .volume(order.getVolume())
                .value(order.getValue())
                .penalty(order.getPenalty())
                .dueBy(order.getDueBy())
                .status(order.getStatus())
                .assignedVehicleId(order.getAssignedVehicleId())
                .assignedDriverId(order.getAssignedDriverId())
                .otp(includeOtp ? order.getOtp() : null)
                .createdAt(order.getCreatedAt())
                .build();
    }
}
