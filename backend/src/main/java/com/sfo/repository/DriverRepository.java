package com.sfo.repository;

import com.sfo.domain.Driver;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DriverRepository extends MongoRepository<Driver, String> {
    List<Driver> findByStatus(String status);
    List<Driver> findByAssignedWarehouseId(String warehouseId);
}
