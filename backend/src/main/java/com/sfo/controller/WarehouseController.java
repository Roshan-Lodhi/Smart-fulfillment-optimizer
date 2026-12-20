package com.sfo.controller;

import com.sfo.domain.Warehouse;
import com.sfo.dto.response.ApiResponse;
import com.sfo.repository.WarehouseRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/warehouses")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "Warehouses", description = "Warehouse management APIs")
public class WarehouseController {

    private final WarehouseRepository warehouseRepository;

    @GetMapping
    @Operation(summary = "Get all warehouses")
    public ResponseEntity<ApiResponse<List<Warehouse>>> getAll() {
        return ResponseEntity.ok(ApiResponse.success(warehouseRepository.findAll()));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get warehouse by ID")
    public ResponseEntity<ApiResponse<Warehouse>> getById(@PathVariable String id) {
        return warehouseRepository.findById(id)
                .map(w -> ResponseEntity.ok(ApiResponse.success(w)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    @Operation(summary = "Create a warehouse")
    public ResponseEntity<ApiResponse<Warehouse>> create(@RequestBody Warehouse warehouse) {
        Warehouse saved = warehouseRepository.save(warehouse);
        return ResponseEntity.ok(ApiResponse.success("Warehouse created", saved));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Update a warehouse")
    public ResponseEntity<ApiResponse<Warehouse>> update(
            @PathVariable String id, @RequestBody Warehouse warehouse) {
        warehouse.setId(id);
        return ResponseEntity.ok(ApiResponse.success("Warehouse updated", warehouseRepository.save(warehouse)));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Delete a warehouse")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable String id) {
        warehouseRepository.deleteById(id);
        return ResponseEntity.ok(ApiResponse.success("Warehouse deleted", null));
    }

    @GetMapping("/active")
    @Operation(summary = "Get active warehouses")
    public ResponseEntity<ApiResponse<List<Warehouse>>> getActive() {
        return ResponseEntity.ok(ApiResponse.success(warehouseRepository.findByStatus("ACTIVE")));
    }
}
