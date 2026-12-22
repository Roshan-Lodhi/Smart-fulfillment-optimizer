package com.sfo.backend.controller;

import com.sfo.backend.dto.SaveSnapshotRequest;
import com.sfo.backend.dto.SimulationComparisonResponse;
import com.sfo.backend.dto.SimulationRunRequest;
import com.sfo.backend.dto.SimulationSnapshotResponse;
import com.sfo.backend.service.SimulationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/simulations")
@PreAuthorize("hasAnyRole('WAREHOUSE_MANAGER', 'SUPER_ADMIN')")
@RequiredArgsConstructor
@Tag(name = "What-If Simulations", description = "In-memory capacity/fuel/penalty sensitivity simulations and persisted snapshots")
public class SimulationController {

    private final SimulationService simulationService;

    @PostMapping("/run")
    @Operation(summary = "Run baseline vs. modified parameter simulation without mutating orders")
    public ResponseEntity<SimulationComparisonResponse> runSimulation(
            @Valid @RequestBody SimulationRunRequest request
    ) {
        return ResponseEntity.ok(simulationService.runSimulation(request));
    }

    @PostMapping("/snapshots")
    @Operation(summary = "Persist a simulation scenario snapshot")
    public ResponseEntity<SimulationSnapshotResponse> saveSnapshot(
            @Valid @RequestBody SaveSnapshotRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(simulationService.saveSnapshot(request, authentication));
    }

    @GetMapping("/snapshots")
    @Operation(summary = "List all saved simulation snapshots")
    public ResponseEntity<List<SimulationSnapshotResponse>> getAllSnapshots() {
        return ResponseEntity.ok(simulationService.getAllSnapshots());
    }

    @DeleteMapping("/snapshots/{id}")
    @Operation(summary = "Delete a saved simulation snapshot by ID")
    public ResponseEntity<Void> deleteSnapshot(@PathVariable String id) {
        simulationService.deleteSnapshot(id);
        return ResponseEntity.noContent().build();
    }
}
