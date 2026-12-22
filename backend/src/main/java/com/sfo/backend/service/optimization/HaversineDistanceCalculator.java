package com.sfo.backend.service.optimization;

import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.stereotype.Component;

@Component
public class HaversineDistanceCalculator {

    private static final double EARTH_RADIUS_KM = 6371.0;

    public double distanceKm(GeoJsonPoint from, GeoJsonPoint to) {
        if (from == null || to == null) {
            return 0.0;
        }
        // GeoJsonPoint stores x = longitude, y = latitude
        return calculateKm(from.getY(), from.getX(), to.getY(), to.getX());
    }

    public static double calculateKm(double lat1, double lng1, double lat2, double lng2) {
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double radLat1 = Math.toRadians(lat1);
        double radLat2 = Math.toRadians(lat2);

        double sinHalfLat = Math.sin(dLat / 2.0);
        double sinHalfLng = Math.sin(dLng / 2.0);

        double h = sinHalfLat * sinHalfLat
                + Math.cos(radLat1) * Math.cos(radLat2) * sinHalfLng * sinHalfLng;

        double c = 2.0 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0.0, 1.0 - h)));
        return EARTH_RADIUS_KM * c;
    }
}
