package com.sfo.backend.repository;

import com.sfo.backend.model.Order;
import com.sfo.backend.model.OrderStatus;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface OrderRepository extends MongoRepository<Order, String> {

    Optional<Order> findByTrackingCodeIgnoreCase(String trackingCode);

    boolean existsByTrackingCodeIgnoreCase(String trackingCode);

    List<Order> findByStatus(OrderStatus status);

    List<Order> findByAssignedDriverId(String assignedDriverId);

    List<Order> findByCustomerEmailIgnoreCase(String customerEmail);
}
