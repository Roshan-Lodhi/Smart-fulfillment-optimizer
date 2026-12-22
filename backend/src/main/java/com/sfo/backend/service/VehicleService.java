package com.sfo.backend.service;

import com.sfo.backend.dto.VehicleRequest;
import com.sfo.backend.dto.VehicleResponse;
import com.sfo.backend.exception.DuplicateResourceException;
import com.sfo.backend.exception.ResourceNotFoundException;
import com.sfo.backend.model.Vehicle;
import com.sfo.backend.model.VehicleStatus;
import com.sfo.backend.repository.VehicleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class VehicleService {

    private final VehicleRepository vehicleRepository;

    public List<VehicleResponse> getVehicles(VehicleStatus status, String warehouseId) {
        String hubId = (warehouseId != null && !warehouseId.isBlank()) ? warehouseId.trim() : null;
        List<Vehicle> list;
        if (status != null && hubId != null) {
            list = vehicleRepository.findByStatusAndWarehouseId(status, hubId);
        } else if (status != null) {
            list = vehicleRepository.findByStatus(status);
        } else if (hubId != null) {
            list = vehicleRepository.findByWarehouseId(hubId);
        } else {
            list = vehicleRepository.findAll();
        }
        return list.stream().map(VehicleResponse::from).toList();
    }

    public VehicleResponse createVehicle(VehicleRequest request) {
        String normalizedNumber = request.getVehicleNumber().trim().toUpperCase(Locale.ROOT);
        if (vehicleRepository.existsByVehicleNumberIgnoreCase(normalizedNumber)) {
            throw new DuplicateResourceException("Vehicle with number '" + normalizedNumber + "' already exists");
        }

        Vehicle vehicle = Vehicle.builder()
                .vehicleNumber(normalizedNumber)
                .type(request.getType().trim())
                .maxWeightKg(request.getMaxWeightKg())
                .maxVolumeCbm(request.getMaxVolumeCbm())
                .driverId(request.getDriverId())
                .warehouseId(request.getWarehouseId())
                .status(request.getStatus() != null ? request.getStatus() : VehicleStatus.IDLE)
                .createdAt(Instant.now())
                .build();

        return VehicleResponse.from(vehicleRepository.save(vehicle));
    }

    public VehicleResponse updateVehicle(String id, VehicleRequest request) {
        Vehicle existing = vehicleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Vehicle not found with id: " + id));

        String normalizedNumber = request.getVehicleNumber().trim().toUpperCase(Locale.ROOT);
        if (!existing.getVehicleNumber().equalsIgnoreCase(normalizedNumber)
                && vehicleRepository.existsByVehicleNumberIgnoreCase(normalizedNumber)) {
            throw new DuplicateResourceException("Vehicle with number '" + normalizedNumber + "' already exists");
        }

        existing.setVehicleNumber(normalizedNumber);
        existing.setType(request.getType().trim());
        existing.setMaxWeightKg(request.getMaxWeightKg());
        existing.setMaxVolumeCbm(request.getMaxVolumeCbm());
        existing.setDriverId(request.getDriverId());
        existing.setWarehouseId(request.getWarehouseId());
        if (request.getStatus() != null) {
            existing.setStatus(request.getStatus());
        }

        return VehicleResponse.from(vehicleRepository.save(existing));
    }

    public void deleteVehicle(String id) {
        if (!vehicleRepository.existsById(id)) {
            throw new ResourceNotFoundException("Vehicle not found with id: " + id);
        }
        vehicleRepository.deleteById(id);
    }
}
