package com.sfo.backend.repository;

import com.sfo.backend.model.Vehicle;
import com.sfo.backend.model.VehicleStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface VehicleRepository extends MongoRepository<Vehicle, String> {

    boolean existsByVehicleNumberIgnoreCase(String vehicleNumber);

    List<Vehicle> findByStatus(VehicleStatus status);

    List<Vehicle> findByWarehouseId(String warehouseId);

    List<Vehicle> findByStatusAndWarehouseId(VehicleStatus status, String warehouseId);
}
