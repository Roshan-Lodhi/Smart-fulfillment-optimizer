package com.sfo.algorithm;

import com.sfo.domain.Order;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

/**
 * 2D Knapsack Algorithm for Order Selection.
 *
 * Selects the optimal combination of orders given:
 *   - Vehicle weight capacity (kg)
 *   - Vehicle volume capacity (cbm)
 *
 * Uses Dynamic Programming with 2D table: dp[weight][volume]
 *
 * Priority scoring: value + priority_bonus + penalty_saved
 */
@Slf4j
@Component
public class KnapsackAlgorithm {

    // Weight/volume are stored as doubles; we scale to integers for DP
    private static final int SCALE = 10; // 1 unit = 0.1 kg or 0.1 cbm

    /**
     * Select the best combination of orders.
     *
     * @param orders            candidate orders (must have lat/lng)
     * @param maxWeightKg       vehicle max weight
     * @param maxVolumeCbm      vehicle max volume
     * @param penaltyMultiplier multiplier applied to penalty for scoring
     * @return KnapsackResult containing selected and rejected orders
     */
    public KnapsackResult solve(List<Order> orders,
                                double maxWeightKg,
                                double maxVolumeCbm,
                                double penaltyMultiplier) {
        log.info("Running 2D Knapsack on {} orders, maxWeight={}kg, maxVolume={}cbm",
                orders.size(), maxWeightKg, maxVolumeCbm);

        int n = orders.size();
        int W = (int) Math.round(maxWeightKg * SCALE);   // scaled weight capacity
        int V = (int) Math.round(maxVolumeCbm * SCALE);  // scaled volume capacity

        // Cap DP table size to avoid OOM (max 500 items * reasonable capacity)
        if (W > 5000) W = 5000;
        if (V > 5000) V = 5000;

        // dp[i][w][v] = max score using first i items with weight w and volume v
        // To save memory, use rolling 2D array dp[w][v]
        double[][] dp = new double[W + 1][V + 1];

        for (int i = 0; i < n; i++) {
            Order order = orders.get(i);
            int w = (int) Math.min(Math.round(order.getWeightKg() * SCALE), W);
            int v = (int) Math.min(Math.round(order.getVolumeCbm() * SCALE), V);
            double score = computeScore(order, penaltyMultiplier);

            // Traverse in reverse to avoid using same item twice (0/1 Knapsack)
            for (int cw = W; cw >= w; cw--) {
                for (int cv = V; cv >= v; cv--) {
                    double newScore = dp[cw - w][cv - v] + score;
                    if (newScore > dp[cw][cv]) {
                        dp[cw][cv] = newScore;
                    }
                }
            }
        }

        // Backtrack to find selected items
        List<Order> selected = new ArrayList<>();
        List<Order> rejected = new ArrayList<>(orders);

        int cw = W, cv = V;
        for (int i = n - 1; i >= 0; i--) {
            Order order = orders.get(i);
            int w = (int) Math.min(Math.round(order.getWeightKg() * SCALE), W);
            int v = (int) Math.min(Math.round(order.getVolumeCbm() * SCALE), V);
            double score = computeScore(order, penaltyMultiplier);

            if (cw >= w && cv >= v &&
                    Math.abs(dp[cw][cv] - (dp[cw - w][cv - v] + score)) < 1e-9) {
                selected.add(0, order); // prepend to maintain order
                cw -= w;
                cv -= v;
            }
        }

        rejected.removeAll(selected);

        double totalWeight = selected.stream().mapToDouble(Order::getWeightKg).sum();
        double totalVolume = selected.stream().mapToDouble(Order::getVolumeCbm).sum();
        double totalValue = selected.stream().mapToDouble(Order::getValueCurrency).sum();
        double totalPenaltySaved = selected.stream()
                .mapToDouble(o -> o.getMaxPenalty() != null ? o.getMaxPenalty() : 0)
                .sum();

        log.info("Knapsack result: selected={}, rejected={}, totalWeight={}kg, totalVolume={}cbm",
                selected.size(), rejected.size(), totalWeight, totalVolume);

        return KnapsackResult.builder()
                .selectedOrders(selected)
                .rejectedOrders(rejected)
                .totalWeightKg(totalWeight)
                .totalVolumeCbm(totalVolume)
                .totalValue(totalValue)
                .totalPenaltySaved(totalPenaltySaved)
                .weightUtilizationPercent((totalWeight / maxWeightKg) * 100)
                .volumeUtilizationPercent((totalVolume / maxVolumeCbm) * 100)
                .build();
    }

    /**
     * Compute priority score for an order.
     * Score = value + penalty_saved + priority_bonus
     */
    private double computeScore(Order order, double penaltyMultiplier) {
        double value = order.getValueCurrency() != null ? order.getValueCurrency() : 0;
        double penalty = order.getMaxPenalty() != null ? order.getMaxPenalty() * penaltyMultiplier : 0;
        double priorityBonus = switch (order.getPriority() != null ? order.getPriority() : "LOW") {
            case "URGENT" -> 1000.0;
            case "HIGH"   -> 500.0;
            case "MEDIUM" -> 200.0;
            default       -> 0.0;
        };
        return value + penalty + priorityBonus;
    }

    @lombok.Data
    @lombok.Builder
    @lombok.NoArgsConstructor
    @lombok.AllArgsConstructor
    public static class KnapsackResult {
        private List<Order> selectedOrders;
        private List<Order> rejectedOrders;
        private double totalWeightKg;
        private double totalVolumeCbm;
        private double totalValue;
        private double totalPenaltySaved;
        private double weightUtilizationPercent;
        private double volumeUtilizationPercent;
    }
}
