package com.sfo.controller;

import com.sfo.domain.Vehicle;
import com.sfo.dto.response.ApiResponse;
import com.sfo.repository.VehicleRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/vehicles")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Vehicles", description = "Vehicle management APIs")
public class VehicleController {

    private final VehicleRepository vehicleRepository;

    @GetMapping
    @Operation(summary = "Get all vehicles")
    public ResponseEntity<ApiResponse<List<Vehicle>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(vehicleRepository.findAll()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Vehicle>> getById(@PathVariable String id) {
        return vehicleRepository.findById(id)
                .map(v -> ResponseEntity.ok(ApiResponse.success(v)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Vehicle>> create(@RequestBody Vehicle vehicle) {
        return ResponseEntity.ok(ApiResponse.success("Vehicle created", vehicleRepository.save(vehicle)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Vehicle>> update(@PathVariable String id, @RequestBody Vehicle vehicle) {
        vehicle.setId(id);
        return ResponseEntity.ok(ApiResponse.success("Vehicle updated", vehicleRepository.save(vehicle)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        vehicleRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Vehicle deleted", null));
    }

    @GetMapping("/available")
    public ResponseEntity<ApiResponse<List<Vehicle>>> getAvailable() {
        return ResponseEntity.ok(ApiResponse.success(vehicleRepository.findByStatus("AVAILABLE")));
    }
}
