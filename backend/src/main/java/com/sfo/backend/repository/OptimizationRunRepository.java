package com.sfo.backend.repository;

import com.sfo.backend.model.OptimizationRun;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface OptimizationRunRepository extends MongoRepository<OptimizationRun, String> {

    List<OptimizationRun> findAllByOrderByCreatedAtDesc();

    List<OptimizationRun> findByDriverIdOrderByCreatedAtDesc(String driverId);
}
