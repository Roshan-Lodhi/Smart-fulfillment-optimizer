package com.sfo.backend.service;

import com.sfo.backend.dto.WarehouseRequest;
import com.sfo.backend.dto.WarehouseResponse;
import com.sfo.backend.exception.DuplicateResourceException;
import com.sfo.backend.exception.ResourceNotFoundException;
import com.sfo.backend.model.Warehouse;
import com.sfo.backend.model.WarehouseStatus;
import com.sfo.backend.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
public class WarehouseService {

    private final WarehouseRepository warehouseRepository;

    public List<WarehouseResponse> getAllWarehouses(WarehouseStatus status) {
        List<Warehouse> list = (status != null)
                ? warehouseRepository.findByStatus(status)
                : warehouseRepository.findAll();
        return list.stream().map(WarehouseResponse::from).toList();
    }

    public WarehouseResponse createWarehouse(WarehouseRequest request) {
        String trimmedName = request.getName().trim();
        if (warehouseRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new DuplicateResourceException("Warehouse with name '" + trimmedName + "' already exists");
        }

        Warehouse warehouse = Warehouse.builder()
                .name(trimmedName)
                .city(request.getCity().trim())
                .address(request.getAddress().trim())
                .location(new GeoJsonPoint(request.getLongitude(), request.getLatitude()))
                .managerId(request.getManagerId())
                .capacity(request.getCapacity())
                .status(request.getStatus() != null ? request.getStatus() : WarehouseStatus.ACTIVE)
                .createdAt(Instant.now())
                .build();

        return WarehouseResponse.from(warehouseRepository.save(warehouse));
    }

    public WarehouseResponse updateWarehouse(String id, WarehouseRequest request) {
        Warehouse existing = warehouseRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Warehouse not found with id: " + id));

        String trimmedName = request.getName().trim();
        if (!existing.getName().equalsIgnoreCase(trimmedName)
                && warehouseRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new DuplicateResourceException("Warehouse with name '" + trimmedName + "' already exists");
        }

        existing.setName(trimmedName);
        existing.setCity(request.getCity().trim());
        existing.setAddress(request.getAddress().trim());
        existing.setLocation(new GeoJsonPoint(request.getLongitude(), request.getLatitude()));
        existing.setManagerId(request.getManagerId());
        existing.setCapacity(request.getCapacity());
        if (request.getStatus() != null) {
            existing.setStatus(request.getStatus());
        }

        return WarehouseResponse.from(warehouseRepository.save(existing));
    }
}
