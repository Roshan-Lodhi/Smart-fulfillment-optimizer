package com.sfo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Optional;

/**
 * Nominatim Geocoding Service.
 *
 * Converts addresses to latitude/longitude using the free OpenStreetMap
 * Nominatim API. No API key required.
 *
 * Rate limit: 1 request per second (enforced via rate limiting).
 * Results are cached in Redis to avoid repeated requests.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GeocodingService {

    @Value("${nominatim.base-url}")
    private String nominatimBaseUrl;

    @Value("${nominatim.user-agent}")
    private String userAgent;

    @Value("${nominatim.rate-limit-ms:1100}")
    private long rateLimitMs;

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    private long lastRequestTime = 0;

    /**
     * Geocode an address to lat/lng.
     * Cached result — same address won't hit Nominatim twice.
     *
     * @param address full delivery address
     * @return Optional with [latitude, longitude] or empty if failed
     */
    @Cacheable(value = "geocode", key = "#address", unless = "#result == null || !#result.isPresent()")
    public Optional<double[]> geocode(String address) {
        enforceRateLimit();

        try {
            String url = UriComponentsBuilder.fromHttpUrl(nominatimBaseUrl + "/search")
                    .queryParam("q", address)
                    .queryParam("format", "json")
                    .queryParam("limit", 1)
                    .queryParam("addressdetails", 0)
                    .toUriString();

            log.debug("Geocoding address: {}", address);

            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.set("User-Agent", userAgent);
            org.springframework.http.HttpEntity<Void> entity = new org.springframework.http.HttpEntity<>(headers);

            org.springframework.http.ResponseEntity<String> response = restTemplate.exchange(
                    url, org.springframework.http.HttpMethod.GET, entity, String.class);

            if (response.getBody() == null) {
                log.warn("Empty response for address: {}", address);
                return Optional.empty();
            }

            JsonNode root = objectMapper.readTree(response.getBody());

            if (root.isArray() && root.size() > 0) {
                JsonNode first = root.get(0);
                double lat = first.get("lat").asDouble();
                double lon = first.get("lon").asDouble();
                log.debug("Geocoded '{}' → [{}, {}]", address, lat, lon);
                return Optional.of(new double[]{lat, lon});
            } else {
                log.warn("No results for address: {}", address);
                return Optional.empty();
            }

        } catch (Exception e) {
            log.error("Geocoding failed for '{}': {}", address, e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * Reverse geocode lat/lng to address string.
     */
    public Optional<String> reverseGeocode(double lat, double lon) {
        enforceRateLimit();

        try {
            String url = UriComponentsBuilder.fromHttpUrl(nominatimBaseUrl + "/reverse")
                    .queryParam("lat", lat)
                    .queryParam("lon", lon)
                    .queryParam("format", "json")
                    .toUriString();

            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.set("User-Agent", userAgent);
            org.springframework.http.HttpEntity<Void> entity = new org.springframework.http.HttpEntity<>(headers);

            org.springframework.http.ResponseEntity<String> response = restTemplate.exchange(
                    url, org.springframework.http.HttpMethod.GET, entity, String.class);

            if (response.getBody() != null) {
                JsonNode root = objectMapper.readTree(response.getBody());
                if (root.has("display_name")) {
                    return Optional.of(root.get("display_name").asText());
                }
            }
        } catch (Exception e) {
            log.error("Reverse geocoding failed for [{},{}]: {}", lat, lon, e.getMessage());
        }

        return Optional.empty();
    }

    /**
     * Enforce Nominatim's 1-request-per-second rate limit.
     */
    private synchronized void enforceRateLimit() {
        long now = System.currentTimeMillis();
        long elapsed = now - lastRequestTime;
        if (elapsed < rateLimitMs) {
            try {
                Thread.sleep(rateLimitMs - elapsed);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }
        lastRequestTime = System.currentTimeMillis();
    }
}
