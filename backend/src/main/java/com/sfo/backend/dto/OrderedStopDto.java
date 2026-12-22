package com.sfo.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderedStopDto {
    private String orderId;
    private String trackingCode;
    private String customerName;
    private int sequence;
    private String address;
    private double lat;
    private double lng;
    private double weight;
    private double volume;
    private double value;
    private double penalty;
    private double distanceFromPrevKm;
    private int etaMinutes;
}
