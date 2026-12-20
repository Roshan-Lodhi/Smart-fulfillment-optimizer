package com.sfo.service;

import com.sfo.domain.Order;
import com.sfo.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStreamReader;
import java.io.Reader;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/**
 * Order Service — CRUD, bulk CSV/Excel upload, geocoding trigger.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository orderRepository;
    private final GeocodingService geocodingService;

    /**
     * Upload orders from CSV file.
     * CSV columns: orderNumber,customerName,phone,email,address,city,state,pincode,
     *              weightKg,volumeCbm,valueCurrency,priority,isCod,codAmount,
     *              penaltyPerHour,maxPenalty,expectedDelivery,warehouseId
     */
    public List<Order> uploadCsv(MultipartFile file, String warehouseId) throws Exception {
        log.info("Processing CSV upload: {}", file.getOriginalFilename());
        List<Order> orders = new ArrayList<>();

        try (Reader reader = new InputStreamReader(file.getInputStream());
             CSVParser parser = new CSVParser(reader,
                     CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).build())) {

            for (CSVRecord record : parser) {
                try {
                    Order order = parseOrderFromCsv(record, warehouseId);
                    orders.add(order);
                } catch (Exception e) {
                    log.warn("Failed to parse CSV row {}: {}", parser.getRecordNumber(), e.getMessage());
                }
            }
        }

        List<Order> saved = orderRepository.saveAll(orders);
        log.info("Saved {} orders from CSV", saved.size());

        // Trigger async geocoding
        triggerGeocoding(saved);

        return saved;
    }

    /**
     * Upload orders from Excel (.xlsx) file.
     */
    public List<Order> uploadExcel(MultipartFile file, String warehouseId) throws Exception {
        log.info("Processing Excel upload: {}", file.getOriginalFilename());
        List<Order> orders = new ArrayList<>();

        try (Workbook workbook = new XSSFWorkbook(file.getInputStream())) {
            Sheet sheet = workbook.getSheetAt(0);
            boolean firstRow = true;

            for (Row row : sheet) {
                if (firstRow) { firstRow = false; continue; } // skip header
                if (isRowEmpty(row)) continue;

                try {
                    Order order = parseOrderFromExcel(row, warehouseId);
                    orders.add(order);
                } catch (Exception e) {
                    log.warn("Failed to parse Excel row {}: {}", row.getRowNum(), e.getMessage());
                }
            }
        }

        List<Order> saved = orderRepository.saveAll(orders);
        log.info("Saved {} orders from Excel", saved.size());
        triggerGeocoding(saved);
        return saved;
    }

    /**
     * Async geocoding — processes all ungeocoded orders.
     */
    @Async
    public CompletableFuture<Void> triggerGeocoding(List<Order> orders) {
        log.info("Starting async geocoding for {} orders", orders.size());

        for (Order order : orders) {
            if (Boolean.TRUE.equals(order.getGeocoded())) continue;

            String fullAddress = buildFullAddress(order);
            geocodingService.geocode(fullAddress).ifPresentOrElse(
                    coords -> {
                        order.setLatitude(coords[0]);
                        order.setLongitude(coords[1]);
                        order.setGeocoded(true);
                        order.setGeocodingStatus("SUCCESS");
                        orderRepository.save(order);
                        log.debug("Geocoded order {}: [{}, {}]", order.getOrderNumber(), coords[0], coords[1]);
                    },
                    () -> {
                        order.setGeocodingStatus("FAILED");
                        orderRepository.save(order);
                        log.warn("Geocoding failed for order {}: {}", order.getOrderNumber(), fullAddress);
                    }
            );
        }

        log.info("Geocoding completed for {} orders", orders.size());
        return CompletableFuture.completedFuture(null);
    }

    /**
     * Manually set coordinates for an order (when geocoding fails).
     */
    public Order setManualCoordinates(String orderId, double lat, double lon) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found: " + orderId));
        order.setLatitude(lat);
        order.setLongitude(lon);
        order.setGeocoded(true);
        order.setGeocodingStatus("MANUAL");
        return orderRepository.save(order);
    }

    /**
     * Retry geocoding for all failed orders.
     */
    @Async
    public CompletableFuture<Void> retryFailedGeocodings() {
        List<Order> failed = orderRepository.findUngeocoded();
        log.info("Retrying geocoding for {} failed orders", failed.size());
        return triggerGeocoding(failed);
    }

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    public Order getOrderById(String id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Order not found: " + id));
    }

    public Order updateOrderStatus(String id, String status) {
        Order order = getOrderById(id);
        order.setStatus(status);
        if ("DELIVERED".equals(status)) {
            order.setDeliveredAt(LocalDateTime.now());
        }
        return orderRepository.save(order);
    }

    public void deleteOrder(String id) {
        orderRepository.deleteById(id);
    }

    // ─── Private helpers ───────────────────────────────────────

    private Order parseOrderFromCsv(CSVRecord record, String warehouseId) {
        return Order.builder()
                .orderNumber(getCsvValue(record, "orderNumber", generateOrderNumber()))
                .customerName(getCsvValue(record, "customerName", "Unknown"))
                .customerPhone(getCsvValue(record, "phone", ""))
                .customerEmail(getCsvValue(record, "email", ""))
                .deliveryAddress(getCsvValue(record, "address", ""))
                .city(getCsvValue(record, "city", ""))
                .state(getCsvValue(record, "state", ""))
                .pincode(getCsvValue(record, "pincode", ""))
                .country(getCsvValue(record, "country", "India"))
                .weightKg(parseDouble(getCsvValue(record, "weightKg", "1")))
                .volumeCbm(parseDouble(getCsvValue(record, "volumeCbm", "0.01")))
                .valueCurrency(parseDouble(getCsvValue(record, "valueCurrency", "0")))
                .priority(getCsvValue(record, "priority", "MEDIUM"))
                .isCod("true".equalsIgnoreCase(getCsvValue(record, "isCod", "false")))
                .codAmount(parseDouble(getCsvValue(record, "codAmount", "0")))
                .penaltyPerHour(parseDouble(getCsvValue(record, "penaltyPerHour", "0")))
                .maxPenalty(parseDouble(getCsvValue(record, "maxPenalty", "0")))
                .warehouseId(warehouseId)
                .status("PENDING")
                .geocoded(false)
                .geocodingStatus("PENDING")
                .build();
    }

    private Order parseOrderFromExcel(Row row, String warehouseId) {
        return Order.builder()
                .orderNumber(getCellString(row, 0, generateOrderNumber()))
                .customerName(getCellString(row, 1, "Unknown"))
                .customerPhone(getCellString(row, 2, ""))
                .customerEmail(getCellString(row, 3, ""))
                .deliveryAddress(getCellString(row, 4, ""))
                .city(getCellString(row, 5, ""))
                .state(getCellString(row, 6, ""))
                .pincode(getCellString(row, 7, ""))
                .weightKg(getCellDouble(row, 8, 1.0))
                .volumeCbm(getCellDouble(row, 9, 0.01))
                .valueCurrency(getCellDouble(row, 10, 0.0))
                .priority(getCellString(row, 11, "MEDIUM"))
                .isCod("TRUE".equalsIgnoreCase(getCellString(row, 12, "FALSE")))
                .codAmount(getCellDouble(row, 13, 0.0))
                .penaltyPerHour(getCellDouble(row, 14, 0.0))
                .maxPenalty(getCellDouble(row, 15, 0.0))
                .warehouseId(warehouseId)
                .status("PENDING")
                .geocoded(false)
                .geocodingStatus("PENDING")
                .build();
    }

    private String buildFullAddress(Order order) {
        StringBuilder sb = new StringBuilder();
        if (order.getDeliveryAddress() != null) sb.append(order.getDeliveryAddress()).append(", ");
        if (order.getCity() != null) sb.append(order.getCity()).append(", ");
        if (order.getState() != null) sb.append(order.getState()).append(", ");
        if (order.getPincode() != null) sb.append(order.getPincode()).append(", ");
        if (order.getCountry() != null) sb.append(order.getCountry());
        return sb.toString();
    }

    private String generateOrderNumber() {
        return "ORD-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private String getCsvValue(CSVRecord record, String col, String defaultVal) {
        try {
            String val = record.get(col);
            return (val != null && !val.isBlank()) ? val.trim() : defaultVal;
        } catch (Exception e) { return defaultVal; }
    }

    private double parseDouble(String val) {
        try { return Double.parseDouble(val.trim()); } catch (Exception e) { return 0.0; }
    }

    private String getCellString(Row row, int col, String defaultVal) {
        try {
            Cell cell = row.getCell(col);
            if (cell == null) return defaultVal;
            return switch (cell.getCellType()) {
                case STRING -> cell.getStringCellValue().trim();
                case NUMERIC -> String.valueOf((long) cell.getNumericCellValue());
                case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
                default -> defaultVal;
            };
        } catch (Exception e) { return defaultVal; }
    }

    private double getCellDouble(Row row, int col, double defaultVal) {
        try {
            Cell cell = row.getCell(col);
            if (cell == null) return defaultVal;
            if (cell.getCellType() == CellType.NUMERIC) return cell.getNumericCellValue();
            if (cell.getCellType() == CellType.STRING) return Double.parseDouble(cell.getStringCellValue().trim());
            return defaultVal;
        } catch (Exception e) { return defaultVal; }
    }

    private boolean isRowEmpty(Row row) {
        if (row == null) return true;
        for (Cell cell : row) {
            if (cell != null && cell.getCellType() != CellType.BLANK) return false;
        }
        return true;
    }
}
