package com.sfo.repository;

import com.sfo.domain.DriverLocation;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DriverLocationRepository extends MongoRepository<DriverLocation, String> {
    Optional<DriverLocation> findTopByDriverIdOrderByRecordedAtDesc(String driverId);
    List<DriverLocation> findByDriverIdOrderByRecordedAtAsc(String driverId);
    List<DriverLocation> findByOptimizationResultIdOrderByRecordedAtAsc(String optimizationResultId);
}
