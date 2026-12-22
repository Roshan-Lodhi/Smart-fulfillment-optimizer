package com.sfo.backend.controller;

import com.sfo.backend.dto.AnalyticsSummaryResponse;
import com.sfo.backend.service.AnalyticsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/analytics")
@PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN')")
@RequiredArgsConstructor
@Tag(name = "Analytics", description = "Live MongoDB operational & optimization KPI aggregations")
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/summary")
    @Operation(summary = "Aggregate live order, fleet utilization, and optimization run KPIs")
    public ResponseEntity<AnalyticsSummaryResponse> getSummary() {
        return ResponseEntity.ok(analyticsService.getSummary());
    }
}
