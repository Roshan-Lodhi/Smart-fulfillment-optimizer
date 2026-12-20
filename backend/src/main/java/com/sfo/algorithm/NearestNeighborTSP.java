package com.sfo.algorithm;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * Nearest Neighbor Heuristic + 2-Opt Local Search.
 *
 * Used when stops > 15 where Held-Karp becomes computationally infeasible.
 *
 * Step 1: Nearest Neighbor — greedy construction starting from warehouse.
 * Step 2: 2-Opt — iterative improvement by reversing route segments.
 *
 * Time Complexity: O(n²) for NN + O(n² × iterations) for 2-Opt
 */
@Slf4j
@Component
public class NearestNeighborTSP {

    private static final double INF = Double.MAX_VALUE / 2;

    /**
     * Solve large TSP using Nearest Neighbor + 2-Opt.
     *
     * @param distanceMatrix n×n distance matrix (index 0 = warehouse)
     * @param maxIterations  maximum 2-opt iterations (configurable)
     * @return TspResult with visit sequence and total distance
     */
    public HeldKarpTSP.TspResult solve(double[][] distanceMatrix, int maxIterations) {
        int n = distanceMatrix.length;
        log.info("Running Nearest Neighbor + 2-Opt on {} nodes", n);

        // Step 1: Nearest Neighbor construction
        List<Integer> route = nearestNeighbor(distanceMatrix, n);

        // Step 2: 2-Opt improvement
        route = twoOpt(route, distanceMatrix, maxIterations);

        double totalDistance = calculateTotalDistance(route, distanceMatrix);

        log.info("NN+2-Opt result: distance={:.2f}km, route={}", totalDistance, route);

        return HeldKarpTSP.TspResult.builder()
                .visitSequence(route)
                .totalDistance(totalDistance)
                .build();
    }

    /**
     * Nearest Neighbor greedy construction.
     * Start at node 0 (warehouse), always go to nearest unvisited.
     */
    private List<Integer> nearestNeighbor(double[][] dist, int n) {
        boolean[] visited = new boolean[n];
        List<Integer> route = new ArrayList<>();

        int current = 0;
        route.add(current);
        visited[current] = true;

        for (int step = 1; step < n; step++) {
            double bestDist = INF;
            int bestNext = -1;

            for (int next = 0; next < n; next++) {
                if (!visited[next] && dist[current][next] < bestDist) {
                    bestDist = dist[current][next];
                    bestNext = next;
                }
            }

            if (bestNext == -1) break;

            route.add(bestNext);
            visited[bestNext] = true;
            current = bestNext;
        }

        route.add(0); // return to warehouse
        return route;
    }

    /**
     * 2-Opt local search improvement.
     * Iteratively reverse route segments to reduce total distance.
     */
    private List<Integer> twoOpt(List<Integer> route, double[][] dist, int maxIterations) {
        int n = route.size();
        boolean improved = true;
        int iterations = 0;

        while (improved && iterations < maxIterations) {
            improved = false;
            iterations++;

            for (int i = 1; i < n - 2; i++) {
                for (int k = i + 1; k < n - 1; k++) {
                    // Calculate distance change if we reverse segment [i..k]
                    double delta = dist[route.get(i - 1)][route.get(k)]
                            + dist[route.get(i)][route.get(k + 1)]
                            - dist[route.get(i - 1)][route.get(i)]
                            - dist[route.get(k)][route.get(k + 1)];

                    if (delta < -1e-10) { // improvement found
                        // Reverse segment i..k
                        reverseSegment(route, i, k);
                        improved = true;
                    }
                }
            }
        }

        log.debug("2-Opt finished in {} iterations", iterations);
        return route;
    }

    private void reverseSegment(List<Integer> route, int i, int k) {
        while (i < k) {
            int temp = route.get(i);
            route.set(i, route.get(k));
            route.set(k, temp);
            i++;
            k--;
        }
    }

    private double calculateTotalDistance(List<Integer> route, double[][] dist) {
        double total = 0;
        for (int i = 0; i < route.size() - 1; i++) {
            total += dist[route.get(i)][route.get(i + 1)];
        }
        return total;
    }
}
