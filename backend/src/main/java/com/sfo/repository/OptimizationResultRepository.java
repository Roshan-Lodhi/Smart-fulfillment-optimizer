package com.sfo.repository;

import com.sfo.domain.OptimizationResult;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OptimizationResultRepository extends MongoRepository<OptimizationResult, String> {
    List<OptimizationResult> findByWarehouseIdOrderByCreatedAtDesc(String warehouseId);
    Page<OptimizationResult> findByStatus(String status, Pageable pageable);
    List<OptimizationResult> findTop10ByOrderByCreatedAtDesc();
}
