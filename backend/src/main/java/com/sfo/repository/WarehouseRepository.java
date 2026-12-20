package com.sfo.repository;

import com.sfo.domain.Warehouse;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WarehouseRepository extends MongoRepository<Warehouse, String> {
    Optional<Warehouse> findByCode(String code);
    List<Warehouse> findByStatus(String status);
    boolean existsByCode(String code);
}
