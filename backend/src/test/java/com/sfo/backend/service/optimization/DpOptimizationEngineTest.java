package com.sfo.backend.service.optimization;

import com.sfo.backend.dto.OrderedStopDto;
import com.sfo.backend.model.Order;
import com.sfo.backend.model.OrderStatus;
import com.sfo.backend.service.optimization.DpOptimizationEngine.KnapsackResult;
import com.sfo.backend.service.optimization.DpOptimizationEngine.OptimizationEngineOutput;
import com.sfo.backend.service.optimization.DpOptimizationEngine.TspResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class DpOptimizationEngineTest {

    private HaversineDistanceCalculator distanceCalculator;
    private DpOptimizationEngine engine;

    // Mumbai Central Depot: 19.0760 N, 72.8777 E -> GeoJsonPoint(lng, lat)
    private static final GeoJsonPoint MUMBAI_DEPOT = new GeoJsonPoint(72.8777, 19.0760);

    @BeforeEach
    void setUp() {
        distanceCalculator = new HaversineDistanceCalculator();
        engine = new DpOptimizationEngine(distanceCalculator);
    }

    @Test
    void haversineDistance_calculatesAccurateKmBetweenMumbaiAndPune() {
        GeoJsonPoint pune = new GeoJsonPoint(73.8567, 18.5204);

        double kmForward = distanceCalculator.distanceKm(MUMBAI_DEPOT, pune);
        double kmReverse = distanceCalculator.distanceKm(pune, MUMBAI_DEPOT);
        double kmZero = distanceCalculator.distanceKm(MUMBAI_DEPOT, MUMBAI_DEPOT);

        assertThat(kmForward).isCloseTo(120.1, within(2.0));
        assertThat(kmForward).isCloseTo(kmReverse, within(0.001));
        assertThat(kmZero).isCloseTo(0.0, within(0.0001));
    }

    @Test
    void solveKnapsack2D_respectsWeightAndVolumeAndMaximizesBenefit() {
        List<Order> candidates = List.of(
                order("ORD-A", 50.0, 0.5, 1000.0, 500.0, 19.12, 72.90),
                order("ORD-B", 60.0, 0.6, 2000.0, 1000.0, 19.18, 72.95),
                order("ORD-C", 70.0, 0.7, 1200.0, 200.0, 19.22, 72.97),
                order("ORD-HEAVY", 200.0, 0.8, 9000.0, 1000.0, 19.25, 72.86)
        );

        KnapsackResult result = engine.solveKnapsack2D(110.0, 1.1, candidates, 1.0);

        assertThat(result.selectedOrders())
                .extracting(Order::getId)
                .containsExactlyInAnyOrder("ORD-A", "ORD-B");
        assertThat(result.usedWeightKg()).isLessThanOrEqualTo(110.0);
        assertThat(result.usedVolumeCbm()).isLessThanOrEqualTo(1.1);
        assertThat(result.totalValue()).isEqualTo(3000.0);
        assertThat(result.penaltySaved()).isEqualTo(1500.0);

        assertThat(result.rejectedOrders())
                .anySatisfy(rej -> {
                    assertThat(rej.getOrderId()).isEqualTo("ORD-HEAVY");
                    assertThat(rej.getReason()).containsIgnoringCase("weight");
                });
    }

    @Test
    void solveTSP_heldKarpMatchesExactBruteForceShortestTour() {
        List<Order> stops = List.of(
                order("S1", 10, 0.1, 100, 10, 19.05, 72.83),
                order("S2", 10, 0.1, 100, 10, 19.12, 72.91),
                order("S3", 10, 0.1, 100, 10, 19.22, 72.98),
                order("S4", 10, 0.1, 100, 10, 19.16, 73.00),
                order("S5", 10, 0.1, 100, 10, 19.02, 72.85)
        );

        TspResult tsp = engine.solveTSP(MUMBAI_DEPOT, stops);

        assertThat(tsp.tspAlgorithm()).isEqualTo("Held-Karp DP");
        assertThat(tsp.orderedStops()).hasSize(5);

        double bruteForceBest = findBruteForceShortestTour(MUMBAI_DEPOT, stops);
        assertThat(tsp.totalDistanceKm()).isCloseTo(bruteForceBest, within(0.0001));
    }

    @Test
    void optimize_fallsBackToNearestNeighbor2OptWhenOver15StopsAndComputesKpis() {
        List<Order> seventeenStops = new ArrayList<>();
        for (int i = 0; i < 17; i++) {
            double lat = 19.00 + (i % 5) * 0.04;
            double lng = 72.80 + (i / 5) * 0.04;
            seventeenStops.add(order("ORD-" + i, 20.0, 0.2, 1500.0, 300.0, lat, lng));
        }

        OptimizationEngineOutput output = engine.optimize(
                MUMBAI_DEPOT,
                1000.0,
                10.0,
                seventeenStops,
                96.0,
                10.0,
                1.0
        );

        assertThat(output.algorithmUsed()).isEqualTo("2D Knapsack + Nearest Neighbor + 2-Opt");
        assertThat(output.orderedStops()).hasSize(17);
        assertThat(output.rejectedOrders()).isEmpty();
        assertThat(output.executionTimeMs()).isGreaterThan(0.0);

        assertThat(output.kpis().getTotalValue()).isEqualTo(17 * 1500.0);
        assertThat(output.kpis().getPenaltySaved()).isEqualTo(17 * 300.0);
        assertThat(output.kpis().getDistanceKm()).isGreaterThan(0.0);
        assertThat(output.kpis().getFuelCost()).isGreaterThan(0.0);
        assertThat(output.kpis().getProfit()).isEqualTo(
                output.kpis().getTotalValue() + output.kpis().getPenaltySaved() - output.kpis().getFuelCost()
        );
        assertThat(output.kpis().getWeightUtilPct()).isCloseTo(34.0, within(0.2));
        assertThat(output.kpis().getVolumeUtilPct()).isCloseTo(34.0, within(0.2));
        assertThat(output.kpis().getEstimatedDurationMins()).isGreaterThan(0);

        List<OrderedStopDto> ordered = output.orderedStops();
        for (int i = 0; i < ordered.size(); i++) {
            assertThat(ordered.get(i).getSequence()).isEqualTo(i + 1);
            if (i > 0) {
                assertThat(ordered.get(i).getEtaMinutes())
                        .isGreaterThanOrEqualTo(ordered.get(i - 1).getEtaMinutes());
            }
        }
    }

    private Order order(String id, double weight, double volume, double value, double penalty, double lat, double lng) {
        return Order.builder()
                .id(id)
                .trackingCode("TRK-" + id)
                .customerName("Customer " + id)
                .customerEmail("cust@sfo.com")
                .address("Address " + id)
                .location(new GeoJsonPoint(lng, lat))
                .weight(weight)
                .volume(volume)
                .value(value)
                .penalty(penalty)
                .dueBy("14:00")
                .status(OrderStatus.PENDING)
                .build();
    }

    private double findBruteForceShortestTour(GeoJsonPoint depot, List<Order> stops) {
        int n = stops.size();
        int[] perm = new int[n];
        for (int i = 0; i < n; i++) {
            perm[i] = i;
        }
        return permute(depot, stops, perm, 0);
    }

    private double permute(GeoJsonPoint depot, List<Order> stops, int[] perm, int start) {
        if (start == perm.length) {
            double total = 0.0;
            GeoJsonPoint prev = depot;
            for (int idx : perm) {
                GeoJsonPoint cur = stops.get(idx).getLocation();
                total += distanceCalculator.distanceKm(prev, cur);
                prev = cur;
            }
            total += distanceCalculator.distanceKm(prev, depot);
            return total;
        }

        double best = Double.POSITIVE_INFINITY;
        for (int i = start; i < perm.length; i++) {
            swap(perm, start, i);
            best = Math.min(best, permute(depot, stops, perm, start + 1));
            swap(perm, start, i);
        }
        return best;
    }

    private void swap(int[] arr, int i, int j) {
        int tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
    }
}
