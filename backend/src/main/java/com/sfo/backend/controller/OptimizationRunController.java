package com.sfo.backend.controller;

import com.sfo.backend.dto.OptimizationRunResponse;
import com.sfo.backend.dto.OptimizeRunRequest;
import com.sfo.backend.service.OptimizationRunService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/runs")
@RequiredArgsConstructor
@Tag(name = "Optimization Runs", description = "2D Knapsack + Held-Karp/2-Opt TSP route optimization & dispatch commits")
public class OptimizationRunController {

    private final OptimizationRunService optimizationRunService;

    @PostMapping("/optimize")
    @PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN')")
    @Operation(summary = "Run server-side DP optimization and optionally commit dispatch to orders & vehicle")
    public ResponseEntity<OptimizationRunResponse> optimize(
            @Valid @RequestBody OptimizeRunRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(optimizationRunService.runOptimization(request, authentication));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN', 'DRIVER')")
    @Operation(summary = "List optimization runs (Drivers see only runs assigned to them)")
    public ResponseEntity<List<OptimizationRunResponse>> getRuns(Authentication authentication) {
        return ResponseEntity.ok(optimizationRunService.getRuns(authentication));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN', 'DRIVER')")
    @Operation(summary = "Get a single optimization run by ID")
    public ResponseEntity<OptimizationRunResponse> getRunById(
            @PathVariable String id,
            Authentication authentication
    ) {
        return ResponseEntity.ok(optimizationRunService.getRunById(id, authentication));
    }
}
