package com.sfo.controller;

import com.sfo.dto.request.OptimizeRequest;
import com.sfo.dto.request.SimulateRequest;
import com.sfo.dto.response.ApiResponse;
import com.sfo.dto.response.OptimizationResponse;
import com.sfo.repository.OptimizationResultRepository;
import com.sfo.service.OptimizationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Optimization", description = "Route optimization APIs")
public class OptimizationController {

    private final OptimizationService optimizationService;
    private final OptimizationResultRepository resultRepository;

    @PostMapping("/optimize")
    @Operation(summary = "Run full optimization (Knapsack + TSP + OSRM)")
    public ResponseEntity<ApiResponse<OptimizationResponse>> optimize(
            @Valid @RequestBody OptimizeRequest request) {
        OptimizationResponse result = optimizationService.optimize(request);
        return ResponseEntity.ok(ApiResponse.success("Optimization completed", result));
    }

    @PostMapping("/simulate")
    @Operation(summary = "Run simulation with custom parameters")
    public ResponseEntity<ApiResponse<OptimizationResponse>> simulate(
            @RequestBody SimulateRequest request) {
        OptimizationResponse result = optimizationService.simulate(request);
        return ResponseEntity.ok(ApiResponse.success("Simulation completed", result));
    }

    @GetMapping("/routes/{id}")
    @Operation(summary = "Get optimization result by ID")
    public ResponseEntity<ApiResponse<com.sfo.domain.OptimizationResult>> getRoute(
            @PathVariable String id) {
        return resultRepository.findById(id)
                .map(r -> ResponseEntity.ok(ApiResponse.success(r)))
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/routes")
    @Operation(summary = "Get recent optimization results")
    public ResponseEntity<ApiResponse<List<com.sfo.domain.OptimizationResult>>> getRecentRoutes() {
        return ResponseEntity.ok(ApiResponse.success(
                resultRepository.findTop10ByOrderByCreatedAtDesc()));
    }
}
