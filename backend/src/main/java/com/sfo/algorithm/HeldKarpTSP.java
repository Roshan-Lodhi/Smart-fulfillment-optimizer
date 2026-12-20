package com.sfo.algorithm;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

/**
 * Held-Karp TSP Algorithm (Exact Dynamic Programming).
 *
 * Solves the Traveling Salesman Problem exactly using bitmask DP.
 *
 * State: dp[mask][current] = minimum distance to visit all cities in 'mask'
 *        ending at city 'current'.
 *
 * Time Complexity: O(n² × 2ⁿ) — feasible for n ≤ 15
 * Space Complexity: O(n × 2ⁿ)
 *
 * Route: Warehouse → Customer1 → Customer2 → ... → Warehouse
 */
@Slf4j
@Component
public class HeldKarpTSP {

    private static final double INF = Double.MAX_VALUE / 2;

    /**
     * Solve TSP using Held-Karp DP.
     *
     * @param distanceMatrix n×n symmetric distance matrix (index 0 = warehouse)
     * @return TspResult containing the optimal visiting sequence and total distance
     */
    public TspResult solve(double[][] distanceMatrix) {
        int n = distanceMatrix.length;

        if (n <= 1) {
            return TspResult.builder()
                    .visitSequence(List.of(0))
                    .totalDistance(0.0)
                    .build();
        }

        if (n == 2) {
            return TspResult.builder()
                    .visitSequence(List.of(0, 1, 0))
                    .totalDistance(distanceMatrix[0][1] * 2)
                    .build();
        }

        log.info("Running Held-Karp TSP on {} nodes (including warehouse)", n);

        int states = 1 << n;
        double[][] dp = new double[states][n];
        int[][] parent = new int[states][n];

        // Initialize
        for (double[] row : dp) Arrays.fill(row, INF);
        for (int[] row : parent) Arrays.fill(row, -1);

        // Start at node 0 (warehouse)
        dp[1][0] = 0.0;

        // Fill DP table
        for (int mask = 1; mask < states; mask++) {
            if ((mask & 1) == 0) continue; // must include start node (0)

            for (int last = 0; last < n; last++) {
                if ((mask & (1 << last)) == 0) continue;
                if (dp[mask][last] == INF) continue;

                // Try extending to each unvisited node
                for (int next = 0; next < n; next++) {
                    if ((mask & (1 << next)) != 0) continue;
                    if (distanceMatrix[last][next] == INF) continue;

                    int newMask = mask | (1 << next);
                    double newDist = dp[mask][last] + distanceMatrix[last][next];

                    if (newDist < dp[newMask][next]) {
                        dp[newMask][next] = newDist;
                        parent[newMask][next] = last;
                    }
                }
            }
        }

        // Find best last node (return to warehouse = node 0)
        int fullMask = states - 1;
        double bestDist = INF;
        int bestLast = -1;

        for (int last = 1; last < n; last++) {
            if (dp[fullMask][last] == INF) continue;
            if (distanceMatrix[last][0] == INF) continue;

            double totalDist = dp[fullMask][last] + distanceMatrix[last][0];
            if (totalDist < bestDist) {
                bestDist = totalDist;
                bestLast = last;
            }
        }

        if (bestLast == -1) {
            log.warn("Held-Karp: no valid tour found, falling back to sequential");
            List<Integer> seq = new ArrayList<>();
            for (int i = 0; i < n; i++) seq.add(i);
            seq.add(0);
            return TspResult.builder().visitSequence(seq).totalDistance(INF).build();
        }

        // Backtrack to find path
        List<Integer> path = new ArrayList<>();
        int mask = fullMask;
        int current = bestLast;

        while (current != -1) {
            path.add(0, current);
            int prev = parent[mask][current];
            mask ^= (1 << current);
            current = prev;
        }

        path.add(0); // return to warehouse

        log.info("Held-Karp result: totalDistance={:.2f}km, route={}", bestDist, path);

        return TspResult.builder()
                .visitSequence(path)
                .totalDistance(bestDist)
                .build();
    }

    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class TspResult {
        private List<Integer> visitSequence; // indices into distance matrix
        private double totalDistance;        // km
    }
}
