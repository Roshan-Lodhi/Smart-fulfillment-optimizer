package com.sfo.backend.service.optimization;

import com.sfo.backend.dto.OrderedStopDto;
import com.sfo.backend.dto.RejectedOrderDto;
import com.sfo.backend.model.OptimizationKpis;
import com.sfo.backend.model.Order;
import lombok.RequiredArgsConstructor;
import org.springframework.data.mongodb.core.geo.GeoJsonPoint;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class DpOptimizationEngine {

    private static final int WEIGHT_BINS = 100;
    private static final int VOLUME_BINS = 80;
    private static final int HELD_KARP_MAX_STOPS = 15;
    private static final double DEFAULT_FUEL_EFFICIENCY_KM_PER_LITRE = 10.0;
    private static final double DEFAULT_AVG_SPEED_KMH = 38.0;
    private static final int DEFAULT_STOP_SERVICE_MINS = 12;

    private final HaversineDistanceCalculator distanceCalculator;

    public record KnapsackResult(
            List<Order> selectedOrders,
            List<RejectedOrderDto> rejectedOrders,
            double usedWeightKg,
            double usedVolumeCbm,
            double totalValue,
            double penaltySaved,
            int dpStatesEvaluated
    ) {}

    public record TspResult(
            List<Order> orderedStops,
            List<Double> legDistancesKm,
            double totalDistanceKm,
            String tspAlgorithm
    ) {}

    public record OptimizationEngineOutput(
            String algorithmUsed,
            double executionTimeMs,
            List<OrderedStopDto> orderedStops,
            List<RejectedOrderDto> rejectedOrders,
            List<String> rejectedOrderIds,
            OptimizationKpis kpis,
            KnapsackResult knapsackResult,
            TspResult tspResult
    ) {}

    /**
     * Solves 2D 0/1 Knapsack DP maximizing sum(order.value + order.penalty * penaltyMultiplier)
     * subject to sum(weight) <= maxWeightKg and sum(volume) <= maxVolumeCbm.
     */
    public KnapsackResult solveKnapsack2D(
            double maxWeightKg,
            double maxVolumeCbm,
            List<Order> candidateOrders,
            double penaltyMultiplier
    ) {
        if (maxWeightKg <= 0 || maxVolumeCbm <= 0 || candidateOrders == null || candidateOrders.isEmpty()) {
            List<RejectedOrderDto> allRejected = new ArrayList<>();
            if (candidateOrders != null) {
                for (Order o : candidateOrders) {
                    allRejected.add(toRejectedDto(o,
                            (maxWeightKg <= 0 || maxVolumeCbm <= 0)
                                    ? "Zero vehicle capacity"
                                    : "No candidate orders"));
                }
            }
            return new KnapsackResult(List.of(), allRejected, 0, 0, 0, 0, 0);
        }

        List<Order> feasibleOrders = new ArrayList<>();
        List<RejectedOrderDto> preRejected = new ArrayList<>();

        for (Order order : candidateOrders) {
            double w = safeDouble(order.getWeight());
            double v = safeDouble(order.getVolume());
            boolean overW = w > maxWeightKg;
            boolean overV = v > maxVolumeCbm;

            if (overW && overV) {
                preRejected.add(toRejectedDto(order, "Exceeds max weight & volume"));
            } else if (overW) {
                preRejected.add(toRejectedDto(order, "Exceeds vehicle weight limit"));
            } else if (overV) {
                preRejected.add(toRejectedDto(order, "Exceeds vehicle volume limit"));
            } else {
                feasibleOrders.add(order);
            }
        }

        int n = feasibleOrders.size();
        if (n == 0) {
            return new KnapsackResult(List.of(), preRejected, 0, 0, 0, 0, 0);
        }

        int wCap = WEIGHT_BINS;
        int vCap = VOLUME_BINS;
        int strideW = vCap + 1;
        int gridSize = (wCap + 1) * (vCap + 1);

        int[] itemW = new int[n];
        int[] itemV = new int[n];
        double[] itemBenefit = new double[n];

        for (int i = 0; i < n; i++) {
            Order o = feasibleOrders.get(i);
            double w = safeDouble(o.getWeight());
            double v = safeDouble(o.getVolume());
            itemW[i] = w <= 0 ? 0 : Math.max(1, Math.min(wCap, (int) Math.round((w / maxWeightKg) * wCap)));
            itemV[i] = v <= 0 ? 0 : Math.max(1, Math.min(vCap, (int) Math.round((v / maxVolumeCbm) * vCap)));
            itemBenefit[i] = safeDouble(o.getValue()) + safeDouble(o.getPenalty()) * penaltyMultiplier;
        }

        double[] prevDp = new double[gridSize];
        double[] currDp = new double[gridSize];
        byte[] decisions = new byte[n * gridSize];
        int statesEvaluated = 0;

        for (int i = 0; i < n; i++) {
            int wi = itemW[i];
            int vi = itemV[i];
            double bi = itemBenefit[i];
            int decOffset = i * gridSize;

            System.arraycopy(prevDp, 0, currDp, 0, gridSize);

            if (wi <= wCap && vi <= vCap) {
                for (int w = wi; w <= wCap; w++) {
                    int rowOffset = w * strideW;
                    int prevRowOffset = (w - wi) * strideW;
                    for (int v = vi; v <= vCap; v++) {
                        statesEvaluated++;
                        double candidateVal = prevDp[prevRowOffset + (v - vi)] + bi;
                        int idx = rowOffset + v;
                        if (candidateVal > currDp[idx]) {
                            currDp[idx] = candidateVal;
                            decisions[decOffset + idx] = 1;
                        }
                    }
                }
            }

            double[] tmp = prevDp;
            prevDp = currDp;
            currDp = tmp;
        }

        // Backtrack selected items
        Set<Integer> selectedIndices = new HashSet<>();
        int remW = wCap;
        int remV = vCap;
        for (int i = n - 1; i >= 0; i--) {
            int idx = i * gridSize + remW * strideW + remV;
            if (decisions[idx] == 1) {
                selectedIndices.add(i);
                remW -= itemW[i];
                remV -= itemV[i];
            }
        }

        // Strict continuous feasibility guard
        double exactW = 0.0;
        double exactV = 0.0;
        for (int idx : selectedIndices) {
            exactW += safeDouble(feasibleOrders.get(idx).getWeight());
            exactV += safeDouble(feasibleOrders.get(idx).getVolume());
        }

        if (exactW > maxWeightKg + 1e-6 || exactV > maxVolumeCbm + 1e-6) {
            List<Integer> sortedPicked = new ArrayList<>(selectedIndices);
            sortedPicked.sort(Comparator.comparingDouble(idx -> {
                Order o = feasibleOrders.get(idx);
                double normLoad = (safeDouble(o.getWeight()) / maxWeightKg)
                        + (safeDouble(o.getVolume()) / maxVolumeCbm) + 1e-6;
                return itemBenefit[idx] / normLoad;
            }));
            for (int dropIdx : sortedPicked) {
                if (exactW <= maxWeightKg + 1e-6 && exactV <= maxVolumeCbm + 1e-6) {
                    break;
                }
                selectedIndices.remove(dropIdx);
                exactW -= safeDouble(feasibleOrders.get(dropIdx).getWeight());
                exactV -= safeDouble(feasibleOrders.get(dropIdx).getVolume());
            }
        }

        // Fill any remaining continuous capacity slack greedily by benefit
        List<Integer> unselectedIndices = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            if (!selectedIndices.contains(i)) {
                unselectedIndices.add(i);
            }
        }
        unselectedIndices.sort((a, b) -> Double.compare(itemBenefit[b], itemBenefit[a]));

        for (int idx : unselectedIndices) {
            Order cand = feasibleOrders.get(idx);
            double cw = safeDouble(cand.getWeight());
            double cv = safeDouble(cand.getVolume());
            if (exactW + cw <= maxWeightKg + 1e-6 && exactV + cv <= maxVolumeCbm + 1e-6) {
                selectedIndices.add(idx);
                exactW += cw;
                exactV += cv;
            }
        }

        List<Order> selectedOrders = new ArrayList<>();
        List<Order> dpRejected = new ArrayList<>();
        double usedWeight = 0.0;
        double usedVolume = 0.0;
        double totalValue = 0.0;
        double penaltySaved = 0.0;

        for (int i = 0; i < n; i++) {
            Order o = feasibleOrders.get(i);
            if (selectedIndices.contains(i)) {
                selectedOrders.add(o);
                usedWeight += safeDouble(o.getWeight());
                usedVolume += safeDouble(o.getVolume());
                totalValue += safeDouble(o.getValue());
                penaltySaved += safeDouble(o.getPenalty()) * penaltyMultiplier;
            } else {
                dpRejected.add(o);
            }
        }

        List<RejectedOrderDto> allRejected = new ArrayList<>();
        for (Order o : dpRejected) {
            boolean wouldExceedW = usedWeight + safeDouble(o.getWeight()) > maxWeightKg + 1e-6;
            boolean wouldExceedV = usedVolume + safeDouble(o.getVolume()) > maxVolumeCbm + 1e-6;

            String reason = "Excluded by 2D Knapsack trade-off";
            if (wouldExceedW && wouldExceedV) {
                reason = "Weight & volume capacity limit";
            } else if (wouldExceedW) {
                reason = "Weight capacity limit";
            } else if (wouldExceedV) {
                reason = "Volume capacity limit";
            }
            allRejected.add(toRejectedDto(o, reason));
        }
        allRejected.addAll(preRejected);

        return new KnapsackResult(
                selectedOrders,
                allRejected,
                usedWeight,
                usedVolume,
                totalValue,
                penaltySaved,
                statesEvaluated
        );
    }

    /**
     * Solves round-trip TSP starting and ending at depot.
     * Uses Held-Karp Bitmask DP for n <= 15, and Nearest Neighbor + 2-Opt for n > 15.
     */
    public TspResult solveTSP(GeoJsonPoint depot, List<Order> selectedOrders) {
        if (selectedOrders == null || selectedOrders.isEmpty()) {
            return new TspResult(List.of(), List.of(), 0.0, "Held-Karp DP");
        }

        int n = selectedOrders.size();
        double[][] dist = buildDistanceMatrix(depot, selectedOrders);

        boolean useHeldKarp = n <= HELD_KARP_MAX_STOPS;
        int[] sequence = useHeldKarp
                ? solveHeldKarp(dist, n)
                : solveNearestNeighbor2Opt(dist, n);

        List<Order> orderedStops = new ArrayList<>(n);
        List<Double> legDistancesKm = new ArrayList<>(n + 1);
        double totalDist = 0.0;
        int prevNode = 0;

        for (int stopIdx : sequence) {
            orderedStops.add(selectedOrders.get(stopIdx));
            int node = stopIdx + 1;
            double leg = dist[prevNode][node];
            legDistancesKm.add(leg);
            totalDist += leg;
            prevNode = node;
        }
        // Return leg to depot
        double returnLeg = dist[prevNode][0];
        legDistancesKm.add(returnLeg);
        totalDist += returnLeg;

        String algoName = useHeldKarp ? "Held-Karp DP" : "Nearest Neighbor + 2-Opt";
        return new TspResult(orderedStops, legDistancesKm, totalDist, algoName);
    }

    /**
     * Runs the complete 2-stage DP optimization pipeline and computes all route KPIs and per-stop ETAs.
     */
    public OptimizationEngineOutput optimize(
            GeoJsonPoint depot,
            double maxWeightKg,
            double maxVolumeCbm,
            List<Order> candidateOrders,
            double fuelPricePerLitre,
            double fuelEfficiencyKmPerLitre,
            double penaltyMultiplier
    ) {
        long startNs = System.nanoTime();

        double effectiveFuelPrice = fuelPricePerLitre > 0 ? fuelPricePerLitre : 96.0;
        double effectiveEfficiency = fuelEfficiencyKmPerLitre > 0 ? fuelEfficiencyKmPerLitre : DEFAULT_FUEL_EFFICIENCY_KM_PER_LITRE;
        double effectivePenaltyMult = penaltyMultiplier > 0 ? penaltyMultiplier : 1.0;

        KnapsackResult knapsack = solveKnapsack2D(maxWeightKg, maxVolumeCbm, candidateOrders, effectivePenaltyMult);
        TspResult tsp = solveTSP(depot, knapsack.selectedOrders());

        List<OrderedStopDto> stopDtos = new ArrayList<>(tsp.orderedStops().size());
        double cumulativeMins = 0.0;

        for (int i = 0; i < tsp.orderedStops().size(); i++) {
            Order stop = tsp.orderedStops().get(i);
            double legKm = tsp.legDistancesKm().get(i);
            double driveMins = (legKm / DEFAULT_AVG_SPEED_KMH) * 60.0;
            cumulativeMins += driveMins + (i == 0 ? 0 : DEFAULT_STOP_SERVICE_MINS);

            double lat = stop.getLocation() != null ? stop.getLocation().getY() : (depot != null ? depot.getY() : 0.0);
            double lng = stop.getLocation() != null ? stop.getLocation().getX() : (depot != null ? depot.getX() : 0.0);

            stopDtos.add(OrderedStopDto.builder()
                    .orderId(stop.getId())
                    .trackingCode(stop.getTrackingCode())
                    .customerName(stop.getCustomerName())
                    .sequence(i + 1)
                    .address(stop.getAddress())
                    .lat(lat)
                    .lng(lng)
                    .weight(safeDouble(stop.getWeight()))
                    .volume(safeDouble(stop.getVolume()))
                    .value(safeDouble(stop.getValue()))
                    .penalty(safeDouble(stop.getPenalty()) * effectivePenaltyMult)
                    .distanceFromPrevKm(round1(legKm))
                    .etaMinutes((int) Math.round(cumulativeMins))
                    .build());
        }

        double returnLegKm = tsp.orderedStops().isEmpty()
                ? 0.0
                : tsp.legDistancesKm().get(tsp.orderedStops().size());
        int finalService = tsp.orderedStops().isEmpty() ? 0 : DEFAULT_STOP_SERVICE_MINS;
        int totalDurationMins = (int) Math.round(
                cumulativeMins + finalService + (returnLegKm / DEFAULT_AVG_SPEED_KMH) * 60.0
        );

        double totalDistanceKm = round1(tsp.totalDistanceKm());
        double estimatedFuelCost = Math.round((totalDistanceKm / effectiveEfficiency) * effectiveFuelPrice);
        double totalValue = Math.round(knapsack.totalValue());
        double penaltySaved = Math.round(knapsack.penaltySaved());
        double profit = totalValue + penaltySaved - estimatedFuelCost;

        double weightUtilPct = maxWeightKg > 0
                ? Math.min(100.0, round1((knapsack.usedWeightKg() / maxWeightKg) * 100.0))
                : 0.0;
        double volumeUtilPct = maxVolumeCbm > 0
                ? Math.min(100.0, round1((knapsack.usedVolumeCbm() / maxVolumeCbm) * 100.0))
                : 0.0;

        List<String> rejectedIds = knapsack.rejectedOrders().stream()
                .map(RejectedOrderDto::getOrderId)
                .toList();

        OptimizationKpis kpis = OptimizationKpis.builder()
                .profit(profit)
                .totalValue(totalValue)
                .penaltySaved(penaltySaved)
                .distanceKm(totalDistanceKm)
                .fuelCost(estimatedFuelCost)
                .weightUtilPct(weightUtilPct)
                .volumeUtilPct(volumeUtilPct)
                .estimatedDurationMins(totalDurationMins)
                .packedCount(stopDtos.size())
                .rejectedCount(knapsack.rejectedOrders().size())
                .build();

        long elapsedNs = System.nanoTime() - startNs;
        double executionTimeMs = Math.max(0.01, round2(elapsedNs / 1_000_000.0));
        String algorithmUsed = "2D Knapsack + " + tsp.tspAlgorithm();

        return new OptimizationEngineOutput(
                algorithmUsed,
                executionTimeMs,
                stopDtos,
                knapsack.rejectedOrders(),
                rejectedIds,
                kpis,
                knapsack,
                tsp
        );
    }

    private double[][] buildDistanceMatrix(GeoJsonPoint depot, List<Order> stops) {
        int n = stops.size();
        int m = n + 1;
        GeoJsonPoint[] points = new GeoJsonPoint[m];
        points[0] = depot;
        for (int i = 0; i < n; i++) {
            GeoJsonPoint loc = stops.get(i).getLocation();
            points[i + 1] = loc != null ? loc : depot;
        }

        double[][] matrix = new double[m][m];
        for (int i = 0; i < m; i++) {
            for (int j = i + 1; j < m; j++) {
                double d = distanceCalculator.distanceKm(points[i], points[j]);
                matrix[i][j] = d;
                matrix[j][i] = d;
            }
        }
        return matrix;
    }

    private int[] solveHeldKarp(double[][] dist, int n) {
        int totalMasks = 1 << n;
        double[] dp = new double[totalMasks * n];
        Arrays.fill(dp, Double.POSITIVE_INFINITY);
        int[] parent = new int[totalMasks * n];
        Arrays.fill(parent, -1);

        for (int i = 0; i < n; i++) {
            int mask = 1 << i;
            dp[mask * n + i] = dist[0][i + 1];
            parent[mask * n + i] = -1;
        }

        for (int mask = 1; mask < totalMasks; mask++) {
            int base = mask * n;
            for (int last = 0; last < n; last++) {
                if ((mask & (1 << last)) == 0) {
                    continue;
                }
                double curDist = dp[base + last];
                if (!Double.isFinite(curDist)) {
                    continue;
                }
                for (int next = 0; next < n; next++) {
                    if ((mask & (1 << next)) != 0) {
                        continue;
                    }
                    int nextMask = mask | (1 << next);
                    double cand = curDist + dist[last + 1][next + 1];
                    int nextIdx = nextMask * n + next;
                    if (cand < dp[nextIdx]) {
                        dp[nextIdx] = cand;
                        parent[nextIdx] = last;
                    }
                }
            }
        }

        int fullMask = totalMasks - 1;
        int bestLast = 0;
        double bestTourDist = Double.POSITIVE_INFINITY;
        for (int last = 0; last < n; last++) {
            double tourDist = dp[fullMask * n + last] + dist[last + 1][0];
            if (tourDist < bestTourDist) {
                bestTourDist = tourDist;
                bestLast = last;
            }
        }

        int[] order = new int[n];
        int curMask = fullMask;
        int curLast = bestLast;
        for (int pos = n - 1; pos >= 0; pos--) {
            order[pos] = curLast;
            int prev = parent[curMask * n + curLast];
            curMask ^= (1 << curLast);
            curLast = prev;
        }
        return order;
    }

    private int[] solveNearestNeighbor2Opt(double[][] dist, int n) {
        boolean[] visited = new boolean[n];
        int[] nnTour = new int[n];
        int currentNode = 0;

        for (int step = 0; step < n; step++) {
            int bestStop = -1;
            double bestDist = Double.POSITIVE_INFINITY;
            for (int s = 0; s < n; s++) {
                if (visited[s]) {
                    continue;
                }
                double d = dist[currentNode][s + 1];
                if (d < bestDist) {
                    bestDist = d;
                    bestStop = s;
                }
            }
            visited[bestStop] = true;
            nnTour[step] = bestStop;
            currentNode = bestStop + 1;
        }

        // Closed tour nodes: [0, nnTour[0]+1, ..., nnTour[n-1]+1, 0]
        int[] routeNodes = new int[n + 2];
        routeNodes[0] = 0;
        for (int i = 0; i < n; i++) {
            routeNodes[i + 1] = nnTour[i] + 1;
        }
        routeNodes[n + 1] = 0;

        boolean improved = true;
        int pass = 0;
        while (improved && pass < 100) {
            improved = false;
            pass++;
            for (int i = 1; i < routeNodes.length - 2; i++) {
                for (int j = i + 1; j < routeNodes.length - 1; j++) {
                    int a = routeNodes[i - 1];
                    int b = routeNodes[i];
                    int c = routeNodes[j];
                    int d = routeNodes[j + 1];

                    double currentCost = dist[a][b] + dist[c][d];
                    double swappedCost = dist[a][c] + dist[b][d];
                    if (swappedCost < currentCost - 1e-9) {
                        int left = i;
                        int right = j;
                        while (left < right) {
                            int tmp = routeNodes[left];
                            routeNodes[left] = routeNodes[right];
                            routeNodes[right] = tmp;
                            left++;
                            right--;
                        }
                        improved = true;
                    }
                }
            }
        }

        int[] result = new int[n];
        for (int i = 0; i < n; i++) {
            result[i] = routeNodes[i + 1] - 1;
        }
        return result;
    }

    private RejectedOrderDto toRejectedDto(Order o, String reason) {
        return RejectedOrderDto.builder()
                .orderId(o.getId())
                .trackingCode(o.getTrackingCode())
                .customerName(o.getCustomerName())
                .weight(safeDouble(o.getWeight()))
                .volume(safeDouble(o.getVolume()))
                .value(safeDouble(o.getValue()))
                .penalty(safeDouble(o.getPenalty()))
                .reason(reason)
                .build();
    }

    private double safeDouble(Double val) {
        return val != null ? val : 0.0;
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }

    private double round2(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
