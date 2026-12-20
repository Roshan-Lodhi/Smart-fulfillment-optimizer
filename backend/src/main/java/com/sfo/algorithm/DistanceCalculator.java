package com.sfo.algorithm;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Haversine Distance Calculator.
 *
 * Computes straight-line (great-circle) distance between two GPS coordinates.
 * Used to build the distance matrix for TSP algorithms.
 *
 * Note: OSRM is used for actual road distances in the final route display.
 *       This is used for optimization matrix construction (faster, no API needed).
 */
@Slf4j
@Component
public class DistanceCalculator {

    private static final double EARTH_RADIUS_KM = 6371.0;

    /**
     * Haversine formula — great-circle distance in km.
     */
    public double haversine(double lat1, double lon1, double lat2, double lon2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);

        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return EARTH_RADIUS_KM * c;
    }

    /**
     * Build n×n distance matrix from coordinate arrays.
     *
     * @param lats  latitude array (index 0 = warehouse)
     * @param lons  longitude array (index 0 = warehouse)
     * @return symmetric distance matrix in km
     */
    public double[][] buildDistanceMatrix(double[] lats, double[] lons) {
        int n = lats.length;
        double[][] matrix = new double[n][n];

        for (int i = 0; i < n; i++) {
            for (int j = 0; j < n; j++) {
                if (i == j) {
                    matrix[i][j] = 0.0;
                } else {
                    matrix[i][j] = haversine(lats[i], lons[i], lats[j], lons[j]);
                }
            }
        }

        log.debug("Built {}x{} distance matrix", n, n);
        return matrix;
    }
}
