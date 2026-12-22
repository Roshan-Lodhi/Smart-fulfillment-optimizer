package com.sfo.backend.repository;

import com.sfo.backend.model.Warehouse;
import com.sfo.backend.model.WarehouseStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface WarehouseRepository extends MongoRepository<Warehouse, String> {

    List<Warehouse> findByStatus(WarehouseStatus status);

    boolean existsByNameIgnoreCase(String name);
}
