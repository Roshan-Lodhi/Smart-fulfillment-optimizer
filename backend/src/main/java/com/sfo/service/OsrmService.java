package com.sfo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.List;

/**
 * OSRM Route Service.
 *
 * Uses the free public OSRM (Open Source Routing Machine) API to generate
 * road-following polylines AFTER the optimization algorithm has determined
 * the visiting sequence.
 *
 * OSRM is ONLY responsible for drawing the road path.
 * ALL optimization logic runs in Java.
 *
 * Public OSRM endpoint: https://router.project-osrm.org
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class OsrmService {

    @Value("${osrm.base-url}")
    private String osrmBaseUrl;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    /**
     * Get road-following route between ordered waypoints.
     *
     * @param coordinates list of [lat, lng] in visit order
     * @return OsrmRouteResult with polyline coordinates and distance/duration
     */
    @Cacheable(value = "osrm-routes", key = "#coordinates.toString()")
    public OsrmRouteResult getRoute(List<double[]> coordinates) {
        if (coordinates == null || coordinates.size() < 2) {
            return OsrmRouteResult.builder()
                    .routeCoordinates(new ArrayList<>())
                    .totalDistanceKm(0)
                    .totalDurationMinutes(0)
                    .build();
        }

        try {
            // Build OSRM coordinate string: lon,lat;lon,lat;...
            StringBuilder coordStr = new StringBuilder();
            for (double[] coord : coordinates) {
                if (coordStr.length() > 0) coordStr.append(";");
                coordStr.append(coord[1]).append(",").append(coord[0]); // OSRM = lon,lat
            }

            String url = String.format("%s/route/v1/driving/%s?overview=full&geometries=geojson&steps=false",
                    osrmBaseUrl, coordStr);

            log.debug("Calling OSRM: {}", url);

            String response = restTemplate.getForObject(url, String.class);

            if (response == null) {
                log.warn("OSRM returned null response");
                return fallbackStraightLine(coordinates);
            }

            JsonNode root = objectMapper.readTree(response);

            if (!"Ok".equals(root.get("code").asText())) {
                log.warn("OSRM error code: {}", root.get("code").asText());
                return fallbackStraightLine(coordinates);
            }

            JsonNode route = root.get("routes").get(0);
            double distanceMeters = route.get("distance").asDouble();
            double durationSeconds = route.get("duration").asDouble();

            // Extract GeoJSON coordinates [lon, lat] → convert to [lat, lon]
            JsonNode coordsNode = route.get("geometry").get("coordinates");
            List<List<Double>> routeCoords = new ArrayList<>();

            for (JsonNode point : coordsNode) {
                List<Double> latLng = new ArrayList<>();
                latLng.add(point.get(1).asDouble()); // lat
                latLng.add(point.get(0).asDouble()); // lon
                routeCoords.add(latLng);
            }

            log.info("OSRM route: {}km, {}min, {} points",
                    String.format("%.2f", distanceMeters / 1000),
                    String.format("%.0f", durationSeconds / 60),
                    routeCoords.size());

            return OsrmRouteResult.builder()
                    .routeCoordinates(routeCoords)
                    .totalDistanceKm(distanceMeters / 1000.0)
                    .totalDurationMinutes((int) (durationSeconds / 60))
                    .build();

        } catch (Exception e) {
            log.error("OSRM request failed: {}", e.getMessage());
            return fallbackStraightLine(coordinates);
        }
    }

    /**
     * Fallback: return straight-line points if OSRM fails.
     * This ensures the app still works without internet access.
     */
    private OsrmRouteResult fallbackStraightLine(List<double[]> coordinates) {
        log.warn("Using straight-line fallback route");
        List<List<Double>> routeCoords = new ArrayList<>();
        double totalDist = 0;

        for (int i = 0; i < coordinates.size(); i++) {
            List<Double> point = new ArrayList<>();
            point.add(coordinates.get(i)[0]);
            point.add(coordinates.get(i)[1]);
            routeCoords.add(point);

            if (i > 0) {
                // Approximate straight-line distance
                double dLat = coordinates.get(i)[0] - coordinates.get(i - 1)[0];
                double dLon = coordinates.get(i)[1] - coordinates.get(i - 1)[1];
                totalDist += Math.sqrt(dLat * dLat + dLon * dLon) * 111; // ~111km per degree
            }
        }

        return OsrmRouteResult.builder()
                .routeCoordinates(routeCoords)
                .totalDistanceKm(totalDist)
                .totalDurationMinutes((int) (totalDist / 40 * 60)) // assume 40km/h avg
                .build();
    }

    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class OsrmRouteResult {
        private List<List<Double>> routeCoordinates; // [[lat, lon], ...]
        private double totalDistanceKm;
        private int totalDurationMinutes;
    }
}
