package com.sfo.repository;

import com.sfo.domain.Order;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface OrderRepository extends MongoRepository<Order, String> {

    Optional<Order> findByOrderNumber(String orderNumber);

    List<Order> findByStatus(String status);

    List<Order> findByStatusAndWarehouseId(String status, String warehouseId);

    Page<Order> findByWarehouseId(String warehouseId, Pageable pageable);

    @Query("{ 'status': 'PENDING', 'geocoded': true, 'warehouseId': ?0 }")
    List<Order> findPendingGeocodedOrders(String warehouseId);

    @Query("{ 'geocoded': { $ne: true } }")
    List<Order> findUngeocoded();

    @Query("{ 'expectedDelivery': { $gte: ?0, $lte: ?1 } }")
    List<Order> findByDeliveryDateRange(LocalDateTime start, LocalDateTime end);

    @Query("{ 'status': 'PENDING', 'geocoded': true }")
    List<Order> findAllPendingGeocoded();

    long countByStatus(String status);

    long countByCreatedAtBetween(LocalDateTime start, LocalDateTime end);

    @Query(value = "{ 'status': 'DELIVERED', 'deliveredAt': { $gte: ?0, $lte: ?1 } }", count = true)
    long countDeliveredBetween(LocalDateTime start, LocalDateTime end);

    List<Order> findByAssignedRouteId(String routeId);

    @Query("{ 'customerName': { $regex: ?0, $options: 'i' } }")
    Page<Order> searchByCustomerName(String name, Pageable pageable);

    boolean existsByOrderNumber(String orderNumber);
}
