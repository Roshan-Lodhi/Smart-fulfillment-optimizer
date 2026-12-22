package com.sfo.backend.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RejectedOrderDto {
    private String orderId;
    private String trackingCode;
    private String customerName;
    private double weight;
    private double volume;
    private double value;
    private double penalty;
    private String reason;
}
