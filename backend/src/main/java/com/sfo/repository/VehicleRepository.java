package com.sfo.repository;

import com.sfo.domain.Vehicle;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface VehicleRepository extends MongoRepository<Vehicle, String> {
    List<Vehicle> findByStatus(String status);
    List<Vehicle> findByAssignedWarehouseId(String warehouseId);
}
