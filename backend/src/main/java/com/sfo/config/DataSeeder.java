package com.sfo.config;

import com.sfo.domain.Warehouse;
import com.sfo.domain.Vehicle;
import com.sfo.domain.Driver;
import com.sfo.repository.WarehouseRepository;
import com.sfo.repository.VehicleRepository;
import com.sfo.repository.DriverRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.util.List;

/**
 * Seeds the database with demo data on first startup.
 * Only runs when MongoDB collections are empty.
 */
@Slf4j
@Configuration
@RequiredArgsConstructor
public class DataSeeder {

    private final WarehouseRepository warehouseRepository;
    private final VehicleRepository vehicleRepository;
    private final DriverRepository driverRepository;

    @Bean
    public CommandLineRunner seedData() {
        return args -> {
            seedWarehouses();
            seedVehicles();
            seedDrivers();
        };
    }

    private void seedWarehouses() {
        if (warehouseRepository.count() > 0) return;
        log.info("Seeding warehouses...");

        List<Warehouse> warehouses = List.of(
            Warehouse.builder()
                .id("wh-mumbai-01")
                .name("Mumbai Central Hub")
                .code("MUM-01")
                .address("JNPT Road, Nhava Sheva")
                .city("Mumbai").state("Maharashtra").pincode("400707").country("India")
                .latitude(18.9388).longitude(72.9450)
                .totalCapacityKg(50000.0).totalCapacityCbm(500.0)
                .usedCapacityKg(28000.0).usedCapacityCbm(280.0)
                .managerName("Rajesh Sharma").managerPhone("9800000001")
                .operatingHoursStart("06:00").operatingHoursEnd("22:00")
                .status("ACTIVE")
                .fuelPricePerLiter(92.0).fuelEfficiencyKmPerLiter(12.0)
                .build(),
            Warehouse.builder()
                .id("wh-andheri-02")
                .name("Andheri Fulfillment Center")
                .code("AND-02")
                .address("MIDC Andheri East")
                .city("Mumbai").state("Maharashtra").pincode("400093").country("India")
                .latitude(19.1109).longitude(72.8724)
                .totalCapacityKg(30000.0).totalCapacityCbm(300.0)
                .usedCapacityKg(15000.0).usedCapacityCbm(150.0)
                .managerName("Priya Patel").managerPhone("9800000002")
                .operatingHoursStart("07:00").operatingHoursEnd("21:00")
                .status("ACTIVE")
                .fuelPricePerLiter(92.0).fuelEfficiencyKmPerLiter(10.0)
                .build(),
            Warehouse.builder()
                .id("wh-pune-03")
                .name("Pune Distribution Center")
                .code("PUN-03")
                .address("Chakan Industrial Area, Pune")
                .city("Pune").state("Maharashtra").pincode("410501").country("India")
                .latitude(18.7573).longitude(73.8782)
                .totalCapacityKg(40000.0).totalCapacityCbm(400.0)
                .usedCapacityKg(12000.0).usedCapacityCbm(120.0)
                .managerName("Suresh Desai").managerPhone("9800000003")
                .operatingHoursStart("06:00").operatingHoursEnd("20:00")
                .status("ACTIVE")
                .fuelPricePerLiter(91.5).fuelEfficiencyKmPerLiter(11.0)
                .build()
        );

        warehouseRepository.saveAll(warehouses);
        log.info("Seeded {} warehouses", warehouses.size());
    }

    private void seedVehicles() {
        if (vehicleRepository.count() > 0) return;
        log.info("Seeding vehicles...");

        List<Vehicle> vehicles = List.of(
            Vehicle.builder()
                .id("vh-001")
                .registrationNumber("MH-01-AB-1234")
                .make("Tata").model("Ace Gold").year(2022).type("MINI_TRUCK")
                .maxWeightKg(750.0).maxVolumeCbm(5.0)
                .fuelType("DIESEL").fuelEfficiencyKmPerLiter(18.0)
                .assignedWarehouseId("wh-mumbai-01")
                .status("AVAILABLE")
                .build(),
            Vehicle.builder()
                .id("vh-002")
                .registrationNumber("MH-02-CD-5678")
                .make("Tata").model("Ultra 1012").year(2021).type("TRUCK")
                .maxWeightKg(5000.0).maxVolumeCbm(30.0)
                .fuelType("DIESEL").fuelEfficiencyKmPerLiter(12.0)
                .assignedWarehouseId("wh-mumbai-01")
                .status("AVAILABLE")
                .build(),
            Vehicle.builder()
                .id("vh-003")
                .registrationNumber("MH-03-EF-9012")
                .make("Mahindra").model("Bolero Maxi Truck").year(2023).type("MINI_TRUCK")
                .maxWeightKg(1000.0).maxVolumeCbm(8.0)
                .fuelType("DIESEL").fuelEfficiencyKmPerLiter(15.0)
                .assignedWarehouseId("wh-andheri-02")
                .status("AVAILABLE")
                .build(),
            Vehicle.builder()
                .id("vh-004")
                .registrationNumber("MH-04-GH-3456")
                .make("Ashok Leyland").model("Dost+").year(2022).type("TRUCK")
                .maxWeightKg(2000.0).maxVolumeCbm(15.0)
                .fuelType("DIESEL").fuelEfficiencyKmPerLiter(13.0)
                .assignedWarehouseId("wh-andheri-02")
                .status("AVAILABLE")
                .build()
        );

        vehicleRepository.saveAll(vehicles);
        log.info("Seeded {} vehicles", vehicles.size());
    }

    private void seedDrivers() {
        if (driverRepository.count() > 0) return;
        log.info("Seeding drivers...");

        List<Driver> drivers = List.of(
            Driver.builder()
                .id("dr-001")
                .employeeId("EMP-001")
                .firstName("Ramesh").lastName("Kumar")
                .phone("9700000001").email("ramesh.driver@sfo.com")
                .licenseNumber("MH0120190012345").licenseType("HMV")
                .assignedVehicleId("vh-002").assignedWarehouseId("wh-mumbai-01")
                .status("AVAILABLE")
                .totalTrips(234).successfulDeliveries(228).averageRating(4.7)
                .totalDistanceKm(18420.0).baseSalary(25000.0)
                .presentToday(true)
                .build(),
            Driver.builder()
                .id("dr-002")
                .employeeId("EMP-002")
                .firstName("Suresh").lastName("Patel")
                .phone("9700000002").email("suresh.driver@sfo.com")
                .licenseNumber("MH0220180023456").licenseType("LMV")
                .assignedVehicleId("vh-001").assignedWarehouseId("wh-mumbai-01")
                .status("AVAILABLE")
                .totalTrips(187).successfulDeliveries(181).averageRating(4.5)
                .totalDistanceKm(12300.0).baseSalary(20000.0)
                .presentToday(true)
                .build(),
            Driver.builder()
                .id("dr-003")
                .employeeId("EMP-003")
                .firstName("Vijay").lastName("Singh")
                .phone("9700000003").email("vijay.driver@sfo.com")
                .licenseNumber("MH0320200034567").licenseType("HMV")
                .assignedVehicleId("vh-004").assignedWarehouseId("wh-andheri-02")
                .status("AVAILABLE")
                .totalTrips(312).successfulDeliveries(305).averageRating(4.9)
                .totalDistanceKm(24100.0).baseSalary(28000.0)
                .presentToday(true)
                .build()
        );

        driverRepository.saveAll(drivers);
        log.info("Seeded {} drivers", drivers.size());
    }
}
