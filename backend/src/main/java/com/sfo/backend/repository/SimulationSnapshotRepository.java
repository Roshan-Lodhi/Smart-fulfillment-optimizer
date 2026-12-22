package com.sfo.backend.repository;

import com.sfo.backend.model.SimulationSnapshot;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface SimulationSnapshotRepository extends MongoRepository<SimulationSnapshot, String> {

    List<SimulationSnapshot> findAllByOrderByCreatedAtDesc();
}
