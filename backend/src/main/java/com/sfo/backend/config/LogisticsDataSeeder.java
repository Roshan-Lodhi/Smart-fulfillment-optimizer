package com.sfo.backend.config;

import com.sfo.backend.model.Order;
import com.sfo.backend.model.OrderStatus;
import com.sfo.backend.model.User;
import com.sfo.backend.model.Vehicle;
import com.sfo.backend.model.VehicleStatus;
import com.sfo.backend.model.Warehouse;
import com.sfo.backend.model.WarehouseStatus;
import com.sfo.backend.repository.OrderRepository;
import com.sfo.backend.repository.UserRepository;
import com.sfo.backend.repository.VehicleRepository;
import com.sfo.backend.repository.WarehouseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.boot.CommandLineRunner;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Slf4j
@Component
@org.springframework.core.annotation.Order(2)
@RequiredArgsConstructor
public class LogisticsDataSeeder implements CommandLineRunner {

    private final WarehouseRepository warehouseRepository;
    private final VehicleRepository vehicleRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final MongoTemplate mongoTemplate;

    @Override
    public void run(String... args) {
        String managerId = userRepository.findByEmailIgnoreCase("manager@sfo.com")
                .map(User::getId)
                .orElse(null);
        String driverId = userRepository.findByEmailIgnoreCase("driver@sfo.com")
                .map(User::getId)
                .orElse(null);

        seedWarehouses(managerId);
        seedVehicles(driverId);
        seedOrders(driverId);
    }

    private void seedWarehouses(String managerId) {
        migrateLegacyWarehouses(managerId);

        if (warehouseRepository.count() > 0) {
            return;
        }

        List<Warehouse> warehouses = List.of(
                Warehouse.builder()
                        .id("wh-mumbai-01")
                        .name("Mumbai Port Hub")
                        .city("Mumbai")
                        .address("JNPT Logistics Park, Navi Mumbai, MH 400707")
                        .location(new GeoJsonPoint(72.8777, 19.0760))
                        .managerId(managerId)
                        .capacity(50000.0)
                        .status(WarehouseStatus.ACTIVE)
                        .createdAt(Instant.now())
                        .build(),
                Warehouse.builder()
                        .id("wh-pune-02")
                        .name("Pune West Hub")
                        .city("Pune")
                        .address("Hinjewadi Phase 2 Logistics Zone, Pune, MH 411057")
                        .location(new GeoJsonPoint(73.8567, 18.5204))
                        .managerId(managerId)
                        .capacity(35000.0)
                        .status(WarehouseStatus.ACTIVE)
                        .createdAt(Instant.now())
                        .build(),
                Warehouse.builder()
                        .id("wh-blr-03")
                        .name("Bangalore Central Hub")
                        .city("Bengaluru")
                        .address("Peenya Industrial Area, Bengaluru, KA 560058")
                        .location(new GeoJsonPoint(77.5946, 12.9716))
                        .managerId(managerId)
                        .capacity(45000.0)
                        .status(WarehouseStatus.ACTIVE)
                        .createdAt(Instant.now())
                        .build()
        );

        warehouseRepository.saveAll(warehouses);
        log.info("Seeded {} regional warehouses into MongoDB warehouses collection", warehouses.size());
    }

    private void seedVehicles(String driverId) {
        long migrated = mongoTemplate.updateMulti(
                Query.query(Criteria.where("status").is("AVAILABLE")),
                new Update().set("status", VehicleStatus.IDLE.name()),
                "vehicles"
        ).getModifiedCount();
        if (migrated > 0) {
            log.info("Migrated {} legacy vehicle record(s) from status AVAILABLE to IDLE", migrated);
        }

        migrateLegacyVehicles(driverId);

        if (vehicleRepository.count() > 0) {
            return;
        }

        List<Vehicle> vehicles = List.of(
                Vehicle.builder()
                        .id("vh-001")
                        .vehicleNumber("MH-04-AB-1234")
                        .type("Tata Ace Gold")
                        .maxWeightKg(750.0)
                        .maxVolumeCbm(6.5)
                        .driverId(driverId)
                        .warehouseId("wh-mumbai-01")
                        .status(VehicleStatus.ON_ROUTE)
                        .createdAt(Instant.now())
                        .build(),
                Vehicle.builder()
                        .id("vh-002")
                        .vehicleNumber("MH-04-CD-5678")
                        .type("Mahindra Bolero Pik-Up")
                        .maxWeightKg(1200.0)
                        .maxVolumeCbm(9.2)
                        .driverId(driverId)
                        .warehouseId("wh-pune-02")
                        .status(VehicleStatus.IDLE)
                        .createdAt(Instant.now())
                        .build(),
                Vehicle.builder()
                        .id("vh-003")
                        .vehicleNumber("MH-12-EF-9012")
                        .type("Eicher Pro 1110")
                        .maxWeightKg(2500.0)
                        .maxVolumeCbm(18.0)
                        .warehouseId("wh-pune-02")
                        .status(VehicleStatus.IDLE)
                        .createdAt(Instant.now())
                        .build(),
                Vehicle.builder()
                        .id("vh-004")
                        .vehicleNumber("KA-01-GH-3456")
                        .type("Ashok Leyland Dost+")
                        .maxWeightKg(1500.0)
                        .maxVolumeCbm(11.0)
                        .warehouseId("wh-blr-03")
                        .status(VehicleStatus.MAINTENANCE)
                        .createdAt(Instant.now())
                        .build()
        );

        vehicleRepository.saveAll(vehicles);
        log.info("Seeded {} fleet vehicles into MongoDB vehicles collection", vehicles.size());
    }

    private void seedOrders(String driverId) {
        if (orderRepository.count() > 0) {
            return;
        }

        List<Order> orders = List.of(
                Order.builder()
                        .trackingCode("SFO-TRK-1001")
                        .customerName("Priya Mehta")
                        .customerEmail("customer@sfo.com")
                        .address("14 Marine Drive, Colaba, Mumbai")
                        .location(new GeoJsonPoint(72.8147, 18.9067))
                        .weight(18.5)
                        .volume(0.24)
                        .value(10500.0)
                        .penalty(2200.0)
                        .dueBy("12:30 PM")
                        .status(OrderStatus.OUT_FOR_DELIVERY)
                        .assignedVehicleId("vh-001")
                        .assignedDriverId(driverId)
                        .otp("4829")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1002")
                        .customerName("Priya Mehta")
                        .customerEmail("customer@sfo.com")
                        .address("88 FC Road, Shivajinagar, Pune")
                        .location(new GeoJsonPoint(73.8415, 18.5284))
                        .weight(12.0)
                        .volume(0.18)
                        .value(7800.0)
                        .penalty(1500.0)
                        .dueBy("02:00 PM")
                        .status(OrderStatus.OUT_FOR_DELIVERY)
                        .assignedVehicleId("vh-001")
                        .assignedDriverId(driverId)
                        .otp("7314")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1003")
                        .customerName("Rohit Sharma")
                        .customerEmail("rohit.sharma@example.in")
                        .address("Sector 17, Vashi, Navi Mumbai")
                        .location(new GeoJsonPoint(72.9986, 19.0771))
                        .weight(110.0)
                        .volume(0.85)
                        .value(12200.0)
                        .penalty(2400.0)
                        .dueBy("12:00 PM")
                        .status(OrderStatus.PENDING)
                        .otp("1942")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1004")
                        .customerName("Geeta Iyer")
                        .customerEmail("geeta.iyer@example.in")
                        .address("Hiranandani Gardens, Powai, Mumbai")
                        .location(new GeoJsonPoint(72.9060, 19.1176))
                        .weight(62.0)
                        .volume(0.48)
                        .value(7800.0)
                        .penalty(1500.0)
                        .dueBy("11:00 AM")
                        .status(OrderStatus.PENDING)
                        .otp("5508")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1005")
                        .customerName("Vikram Patel")
                        .customerEmail("vikram.patel@example.in")
                        .address("MIDC Central Rd, Andheri East, Mumbai")
                        .location(new GeoJsonPoint(72.8697, 19.1136))
                        .weight(95.0)
                        .volume(0.90)
                        .value(6900.0)
                        .penalty(950.0)
                        .dueBy("01:00 PM")
                        .status(OrderStatus.PENDING)
                        .otp("6281")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1006")
                        .customerName("Meera Deshmukh")
                        .customerEmail("meera.d@example.in")
                        .address("Hill Road, Bandra West, Mumbai")
                        .location(new GeoJsonPoint(72.8295, 19.0596))
                        .weight(48.0)
                        .volume(0.36)
                        .value(8500.0)
                        .penalty(1900.0)
                        .dueBy("10:45 AM")
                        .status(OrderStatus.PENDING)
                        .otp("3047")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1007")
                        .customerName("Suresh Menon")
                        .customerEmail("suresh.menon@example.in")
                        .address("Old Mumbai-Pune Hwy, Panvel")
                        .location(new GeoJsonPoint(73.1175, 18.9894))
                        .weight(165.0)
                        .volume(1.45)
                        .value(14800.0)
                        .penalty(2800.0)
                        .dueBy("02:00 PM")
                        .status(OrderStatus.PENDING)
                        .otp("8821")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1008")
                        .customerName("Arjun Malhotra")
                        .customerEmail("arjun.m@example.in")
                        .address("Dr Annie Besant Rd, Worli, Mumbai")
                        .location(new GeoJsonPoint(72.8162, 19.0176))
                        .weight(42.0)
                        .volume(0.35)
                        .value(9200.0)
                        .penalty(2100.0)
                        .dueBy("10:30 AM")
                        .status(OrderStatus.OUT_FOR_DELIVERY)
                        .assignedVehicleId("vh-001")
                        .assignedDriverId(driverId)
                        .otp("9163")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1009")
                        .customerName("Priya Mehta")
                        .customerEmail("customer@sfo.com")
                        .address("Hindmata Flyover, Dadar East, Mumbai")
                        .location(new GeoJsonPoint(72.8478, 19.0178))
                        .weight(54.0)
                        .volume(0.44)
                        .value(7100.0)
                        .penalty(1400.0)
                        .dueBy("09:45 AM")
                        .status(OrderStatus.DELIVERED)
                        .assignedVehicleId("vh-001")
                        .assignedDriverId(driverId)
                        .otp("2470")
                        .createdAt(Instant.now())
                        .build(),
                Order.builder()
                        .trackingCode("SFO-TRK-1010")
                        .customerName("Ananya Iyer")
                        .customerEmail("ananya.iyer@example.in")
                        .address("LBS Marg, Mulund West, Mumbai")
                        .location(new GeoJsonPoint(72.9425, 19.1726))
                        .weight(68.0)
                        .volume(0.55)
                        .value(7600.0)
                        .penalty(1250.0)
                        .dueBy("05:00 PM")
                        .status(OrderStatus.DELIVERED)
                        .assignedVehicleId("vh-002")
                        .assignedDriverId(driverId)
                        .otp("6135")
                        .createdAt(Instant.now())
                        .build()
        );

        orderRepository.saveAll(orders);
        log.info("Seeded {} realistic logistics orders into MongoDB orders collection", orders.size());
    }

    private void migrateLegacyWarehouses(String managerId) {
        List<Document> docs = mongoTemplate.findAll(Document.class, "warehouses");
        int updatedCount = 0;
        for (Document doc : docs) {
            Object idObj = doc.get("_id");
            if (idObj == null) {
                continue;
            }
            Update update = new Update();
            boolean dirty = false;

            if (!(doc.get("location") instanceof Document locDoc) || !(locDoc.get("coordinates") instanceof List<?>)) {
                double[] lngLat = resolveLegacyCoords(doc);
                update.set("location", new GeoJsonPoint(lngLat[0], lngLat[1]));
                dirty = true;
            }
            if (doc.getString("managerId") == null && managerId != null) {
                update.set("managerId", managerId);
                dirty = true;
            }
            if (doc.get("status") == null) {
                update.set("status", WarehouseStatus.ACTIVE.name());
                dirty = true;
            }
            if (dirty) {
                mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(idObj)), update, "warehouses");
                updatedCount++;
            }
        }
        if (updatedCount > 0) {
            log.info("Repaired {} legacy warehouse record(s) with GeoJSON coordinates", updatedCount);
        }
    }

    private void migrateLegacyVehicles(String driverId) {
        List<Document> docs = mongoTemplate.findAll(Document.class, "vehicles");
        String fallbackWarehouseId = warehouseRepository.findAll().stream()
                .findFirst()
                .map(Warehouse::getId)
                .orElse("wh-mumbai-01");

        String[] defaultPlates = {"MH-04-AB-1234", "MH-04-CD-5678", "MH-12-EF-9012", "KA-01-GH-3456"};
        int updatedCount = 0;

        for (int i = 0; i < docs.size(); i++) {
            Document doc = docs.get(i);
            Object idObj = doc.get("_id");
            if (idObj == null) {
                continue;
            }
            String idStr = String.valueOf(idObj);
            Update update = new Update();
            boolean dirty = false;

            String plate = firstNonBlank(
                    doc.getString("vehicleNumber"),
                    doc.getString("plateNumber"),
                    doc.getString("registrationNumber"),
                    doc.getString("number")
            );
            if (doc.getString("vehicleNumber") == null || doc.getString("vehicleNumber").isBlank()) {
                if (plate == null) {
                    plate = defaultPlates[i % defaultPlates.length];
                    if (i >= defaultPlates.length) {
                        plate = "MH-04-SFO-" + (1000 + i);
                    }
                }
                update.set("vehicleNumber", plate.toUpperCase(Locale.ROOT));
                dirty = true;
            }
            if ((doc.getString("driverId") == null || doc.getString("driverId").isBlank())
                    && driverId != null
                    && (i == 0 || "vh-001".equals(idStr))) {
                update.set("driverId", driverId);
                dirty = true;
            }
            if (doc.getString("warehouseId") == null || doc.getString("warehouseId").isBlank()) {
                update.set("warehouseId", fallbackWarehouseId);
                dirty = true;
            }
            if (dirty) {
                mongoTemplate.updateFirst(Query.query(Criteria.where("_id").is(idObj)), update, "vehicles");
                updatedCount++;
            }
        }
        if (updatedCount > 0) {
            log.info("Repaired {} legacy vehicle record(s) with registration/driver/hub fields", updatedCount);
        }
    }

    private double[] resolveLegacyCoords(Document doc) {
        Double lat = asDouble(doc.get("latitude"));
        if (lat == null) lat = asDouble(doc.get("lat"));
        Double lng = asDouble(doc.get("longitude"));
        if (lng == null) lng = asDouble(doc.get("lng"));
        if (lat != null && lng != null) {
            return new double[]{lng, lat};
        }

        String hint = ((doc.getString("city") != null ? doc.getString("city") : "") + " "
                + (doc.getString("name") != null ? doc.getString("name") : "")).toLowerCase(Locale.ROOT);
        if (hint.contains("pune")) return new double[]{73.8567, 18.5204};
        if (hint.contains("bangalore") || hint.contains("bengaluru")) return new double[]{77.5946, 12.9716};
        if (hint.contains("andheri")) return new double[]{72.8697, 19.1136};
        return new double[]{72.8777, 19.0760};
    }

    private Double asDouble(Object val) {
        return val instanceof Number num ? num.doubleValue() : null;
    }

    private String firstNonBlank(String... candidates) {
        for (String c : candidates) {
            if (c != null && !c.isBlank()) {
                return c.trim();
            }
        }
        return null;
    }
}
