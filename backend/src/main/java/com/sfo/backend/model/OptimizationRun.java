package com.sfo.backend.model;

import com.sfo.backend.dto.OrderedStopDto;
import com.sfo.backend.dto.RejectedOrderDto;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "optimization_runs")
public class OptimizationRun {

    @Id
    private String id;

    private String warehouseId;

    private String vehicleId;

    private String driverId;

    private String algorithmUsed;

    private double executionTimeMs;

    private List<OrderedStopDto> orderedStops;

    private List<RejectedOrderDto> rejectedOrders;

    private List<String> rejectedOrderIds;

    private OptimizationKpis kpis;

    @Builder.Default
    private RunStatus status = RunStatus.PLANNED;

    private String createdBy;

    @CreatedDate
    @Builder.Default
    private Instant createdAt = Instant.now();
}
