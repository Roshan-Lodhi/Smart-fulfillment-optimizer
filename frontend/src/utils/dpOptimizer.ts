// ─── Real Dynamic Programming Optimization Engine ─────────────────────────────
// Implements:
//   1. Haversine geodesic distance calculation
//   2. 2D 0/1 Knapsack DP (Weight × Volume constrained benefit maximization)
//   3. Held-Karp Bitmask TSP DP (exact optimal tour for n <= 15 stops)
//   4. Nearest Neighbor + 2-Opt Heuristic (automatic fallback for n > 15 stops)
//   5. Route KPI & per-stop ETA calculation

export interface Coordinate {
  lat: number
  lng: number
  name?: string
}

export interface CandidateOrder {
  id: string
  customer: string
  city: string
  address?: string
  lat: number
  lng: number
  weight: number // kg
  volume: number // cbm (m³)
  value: number // INR order value
  penalty: number // INR late-delivery SLA penalty saved by fulfilling now
  dueBy: string // e.g., "14:00"
}

export interface RejectedOrder extends CandidateOrder {
  reason: string
}

export interface PackedStop extends CandidateOrder {
  stopNumber: number
  distanceFromPreviousKm: number
  cumulativeDistanceKm: number
  etaMins: number
  eta: string
}

export interface Knapsack2DResult {
  selectedOrders: CandidateOrder[]
  rejectedOrders: RejectedOrder[]
  totalBenefit: number
  totalValue: number
  penaltySaved: number
  usedWeight: number
  usedVolume: number
  dpStatesEvaluated: number
}

export type TSPSolverAlgorithm = 'Held-Karp DP' | 'Nearest Neighbor + 2-Opt'

export interface TSPResult {
  orderedStops: CandidateOrder[]
  routePolyline: [number, number][]
  legDistancesKm: number[]
  totalDistanceKm: number
  algorithmUsed: TSPSolverAlgorithm
}

export interface OptimizationConfig {
  depot: Coordinate
  maxWeight: number // kg
  maxVolume: number // cbm
  fuelPricePerLitre?: number // INR/L (default 96)
  fuelEfficiencyKmPerLitre?: number // km/L (default 10)
  avgSpeedKmh?: number // km/h (default 42)
  stopServiceMins?: number // mins per drop (default 12)
  penaltyMultiplier?: number // scale factor for late penalties (default 1.0)
  startTimeMinutesFromMidnight?: number // default 9 * 60 (09:00 AM)
}

export interface OptimizationResultSummary {
  knapsack: Knapsack2DResult
  tsp: TSPResult
  packedStops: PackedStop[]
  rejectedOrders: RejectedOrder[]
  totalProfit: number
  grossBenefit: number
  totalValue: number
  penaltySaved: number
  totalDistanceKm: number
  estimatedFuelCost: number
  weightUtilizationPct: number
  volumeUtilizationPct: number
  estimatedDurationMins: number
  algorithmUsed: TSPSolverAlgorithm
  algorithmSummary: string
  executionTimeMs: number
}

// ─── 1. Haversine Distance Helper ─────────────────────────────────────────────

const EARTH_RADIUS_KM = 6371

const toRadians = (deg: number): number => (deg * Math.PI) / 180

/**
 * Computes great-circle Haversine distance in kilometers between two coordinates.
 */
export function haversineDistanceKm(a: Coordinate, b: Coordinate): number {
  const dLat = toRadians(b.lat - a.lat)
  const dLng = toRadians(b.lng - a.lng)
  const lat1 = toRadians(a.lat)
  const lat2 = toRadians(b.lat)

  const sinHalfLat = Math.sin(dLat / 2)
  const sinHalfLng = Math.sin(dLng / 2)

  const h =
    sinHalfLat * sinHalfLat +
    Math.cos(lat1) * Math.cos(lat2) * sinHalfLng * sinHalfLng

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
  return EARTH_RADIUS_KM * c
}

// ─── 2. 2D 0/1 Knapsack Dynamic Programming ───────────────────────────────────

const WEIGHT_BINS = 100
const VOLUME_BINS = 80

/**
 * Solves 2D 0/1 Knapsack DP maximizing sum(order.value + order.penalty * penaltyMultiplier)
 * subject to sum(weight) <= maxWeight and sum(volume) <= maxVolume.
 */
export function solveKnapsack2D(
  maxWeight: number,
  maxVolume: number,
  orders: CandidateOrder[],
  penaltyMultiplier = 1.0
): Knapsack2DResult {
  if (maxWeight <= 0 || maxVolume <= 0 || orders.length === 0) {
    return {
      selectedOrders: [],
      rejectedOrders: orders.map(o => ({
        ...o,
        reason: maxWeight <= 0 || maxVolume <= 0 ? 'Zero vehicle capacity' : 'No candidate orders',
      })),
      totalBenefit: 0,
      totalValue: 0,
      penaltySaved: 0,
      usedWeight: 0,
      usedVolume: 0,
      dpStatesEvaluated: 0,
    }
  }

  // Separate immediately infeasible items (individually larger than truck capacity)
  const feasibleOrders: CandidateOrder[] = []
  const preRejected: RejectedOrder[] = []

  for (const order of orders) {
    const overW = order.weight > maxWeight
    const overV = order.volume > maxVolume
    if (overW && overV) {
      preRejected.push({ ...order, reason: 'Exceeds max weight & volume' })
    } else if (overW) {
      preRejected.push({ ...order, reason: 'Exceeds vehicle weight limit' })
    } else if (overV) {
      preRejected.push({ ...order, reason: 'Exceeds vehicle volume limit' })
    } else {
      feasibleOrders.push(order)
    }
  }

  const n = feasibleOrders.length
  if (n === 0) {
    return {
      selectedOrders: [],
      rejectedOrders: preRejected,
      totalBenefit: 0,
      totalValue: 0,
      penaltySaved: 0,
      usedWeight: 0,
      usedVolume: 0,
      dpStatesEvaluated: 0,
    }
  }

  const W = WEIGHT_BINS
  const V = VOLUME_BINS
  const strideW = V + 1
  const gridSize = (W + 1) * (V + 1)

  // Scale each item weight & volume onto the discrete DP grid
  const itemW = feasibleOrders.map(o =>
    o.weight <= 0 ? 0 : Math.max(1, Math.min(W, Math.round((o.weight / maxWeight) * W)))
  )
  const itemV = feasibleOrders.map(o =>
    o.volume <= 0 ? 0 : Math.max(1, Math.min(V, Math.round((o.volume / maxVolume) * V)))
  )
  const itemBenefit = feasibleOrders.map(
    o => o.value + o.penalty * penaltyMultiplier
  )

  let prevDp = new Float64Array(gridSize)
  let currDp = new Float64Array(gridSize)
  // Flat decision table for exact backtracking: 1 if item i was taken at state (w, v)
  const decisions = new Uint8Array(n * gridSize)

  let statesEvaluated = 0

  for (let i = 0; i < n; i++) {
    const wi = itemW[i]
    const vi = itemV[i]
    const bi = itemBenefit[i]
    const decOffset = i * gridSize

    currDp.set(prevDp)

    if (wi <= W && vi <= V) {
      for (let w = wi; w <= W; w++) {
        const rowOffset = w * strideW
        const prevRowOffset = (w - wi) * strideW
        for (let v = vi; v <= V; v++) {
          statesEvaluated++
          const candidateVal = prevDp[prevRowOffset + (v - vi)] + bi
          const idx = rowOffset + v
          if (candidateVal > currDp[idx]) {
            currDp[idx] = candidateVal
            decisions[decOffset + idx] = 1
          }
        }
      }
    }

    const tmp = prevDp
    prevDp = currDp
    currDp = tmp
  }

  // Backtrack from optimal state (W, V)
  const selectedIndices = new Set<number>()
  let remW = W
  let remV = V
  for (let i = n - 1; i >= 0; i--) {
    const idx = i * gridSize + remW * strideW + remV
    if (decisions[idx] === 1) {
      selectedIndices.add(i)
      remW -= itemW[i]
      remV -= itemV[i]
    }
  }

  // Strict continuous feasibility guard (handles boundary rounding edge cases)
  let exactW = 0
  let exactV = 0
  for (const idx of selectedIndices) {
    exactW += feasibleOrders[idx].weight
    exactV += feasibleOrders[idx].volume
  }
  if (exactW > maxWeight + 1e-6 || exactV > maxVolume + 1e-6) {
    const sortedPicked = Array.from(selectedIndices).sort(
      (a, b) =>
        itemBenefit[a] / (feasibleOrders[a].weight / maxWeight + feasibleOrders[a].volume / maxVolume + 1e-6) -
        itemBenefit[b] / (feasibleOrders[b].weight / maxWeight + feasibleOrders[b].volume / maxVolume + 1e-6)
    )
    for (const dropIdx of sortedPicked) {
      if (exactW <= maxWeight + 1e-6 && exactV <= maxVolume + 1e-6) break
      selectedIndices.delete(dropIdx)
      exactW -= feasibleOrders[dropIdx].weight
      exactV -= feasibleOrders[dropIdx].volume
    }
  }

  // Fill any remaining continuous slack with highest-benefit unselected items that strictly fit
  const unselectedByBenefit = feasibleOrders
    .map((_, idx) => idx)
    .filter(idx => !selectedIndices.has(idx))
    .sort((a, b) => itemBenefit[b] - itemBenefit[a])

  for (const idx of unselectedByBenefit) {
    const cand = feasibleOrders[idx]
    if (exactW + cand.weight <= maxWeight + 1e-6 && exactV + cand.volume <= maxVolume + 1e-6) {
      selectedIndices.add(idx)
      exactW += cand.weight
      exactV += cand.volume
    }
  }

  const selectedOrders: CandidateOrder[] = []
  const dpRejected: CandidateOrder[] = []

  let usedWeight = 0
  let usedVolume = 0
  let totalValue = 0
  let penaltySaved = 0

  feasibleOrders.forEach((order, idx) => {
    if (selectedIndices.has(idx)) {
      selectedOrders.push(order)
      usedWeight += order.weight
      usedVolume += order.volume
      totalValue += order.value
      penaltySaved += order.penalty * penaltyMultiplier
    } else {
      dpRejected.push(order)
    }
  })

  // Assign clear, accurate rejection reasons for unselected feasible orders
  const rejectedFromDp: RejectedOrder[] = dpRejected.map(order => {
    const wouldExceedW = usedWeight + order.weight > maxWeight + 1e-6
    const wouldExceedV = usedVolume + order.volume > maxVolume + 1e-6

    let reason = 'Excluded by 2D Knapsack trade-off'
    if (wouldExceedW && wouldExceedV) {
      reason = 'Weight & volume capacity limit'
    } else if (wouldExceedW) {
      reason = 'Weight capacity limit'
    } else if (wouldExceedV) {
      reason = 'Volume capacity limit'
    }

    return { ...order, reason }
  })

  return {
    selectedOrders,
    rejectedOrders: [...rejectedFromDp, ...preRejected],
    totalBenefit: totalValue + penaltySaved,
    totalValue,
    penaltySaved,
    usedWeight,
    usedVolume,
    dpStatesEvaluated: statesEvaluated,
  }
}

// ─── 3. Route Optimizer: Held-Karp Bitmask DP (n <= 15) & NN + 2-Opt (n > 15)

const HELD_KARP_MAX_STOPS = 15

function buildDistanceMatrix(depot: Coordinate, stops: CandidateOrder[]): number[][] {
  const nodes: Coordinate[] = [depot, ...stops]
  const m = nodes.length
  const matrix: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0))

  for (let i = 0; i < m; i++) {
    for (let j = i + 1; j < m; j++) {
      const d = haversineDistanceKm(nodes[i], nodes[j])
      matrix[i][j] = d
      matrix[j][i] = d
    }
  }
  return matrix
}

function solveHeldKarp(dist: number[][], n: number): number[] {
  const totalMasks = 1 << n
  const stride = n

  const dp = new Float64Array(totalMasks * stride)
  dp.fill(Infinity)
  const parent = new Int8Array(totalMasks * stride)
  parent.fill(-1)

  // Base cases: Depot (0) -> Stop i (node i + 1)
  for (let i = 0; i < n; i++) {
    const mask = 1 << i
    dp[mask * stride + i] = dist[0][i + 1]
    parent[mask * stride + i] = -1
  }

  // Subset transitions
  for (let mask = 1; mask < totalMasks; mask++) {
    const baseOffset = mask * stride
    for (let last = 0; last < n; last++) {
      if ((mask & (1 << last)) === 0) continue
      const curDist = dp[baseOffset + last]
      if (!Number.isFinite(curDist)) continue

      for (let next = 0; next < n; next++) {
        if ((mask & (1 << next)) !== 0) continue
        const nextMask = mask | (1 << next)
        const candDist = curDist + dist[last + 1][next + 1]
        const nextIdx = nextMask * stride + next
        if (candDist < dp[nextIdx]) {
          dp[nextIdx] = candDist
          parent[nextIdx] = last
        }
      }
    }
  }

  // Close cycle back to Depot (0)
  const fullMask = totalMasks - 1
  let bestLast = 0
  let bestTourDist = Infinity
  for (let last = 0; last < n; last++) {
    const tourDist = dp[fullMask * stride + last] + dist[last + 1][0]
    if (tourDist < bestTourDist) {
      bestTourDist = tourDist
      bestLast = last
    }
  }

  // Reconstruct 0-based stop indices
  const order: number[] = new Array(n)
  let curMask = fullMask
  let curLast = bestLast
  for (let pos = n - 1; pos >= 0; pos--) {
    order[pos] = curLast
    const prev = parent[curMask * stride + curLast]
    curMask ^= 1 << curLast
    curLast = prev
  }

  return order
}

function solveNearestNeighbor2Opt(dist: number[][], n: number): number[] {
  // 1. Greedy Nearest Neighbor starting at Depot (node 0)
  const visited = new Uint8Array(n)
  const tour: number[] = [] // 0-based stop indices (node = idx + 1)
  let currentNode = 0

  for (let step = 0; step < n; step++) {
    let bestStop = -1
    let bestDist = Infinity
    for (let s = 0; s < n; s++) {
      if (visited[s]) continue
      const d = dist[currentNode][s + 1]
      if (d < bestDist) {
        bestDist = d
        bestStop = s
      }
    }
    visited[bestStop] = 1
    tour.push(bestStop)
    currentNode = bestStop + 1
  }

  // 2. 2-Opt Local Search refinement (includes depot edges at both ends)
  // Full closed route indices in node space: [0, tour[0]+1, ..., tour[n-1]+1, 0]
  const routeNodes = [0, ...tour.map(s => s + 1), 0]
  let improved = true
  let guard = 0
  const maxPasses = 100

  while (improved && guard < maxPasses) {
    improved = false
    guard++
    for (let i = 1; i < routeNodes.length - 2; i++) {
      for (let j = i + 1; j < routeNodes.length - 1; j++) {
        const a = routeNodes[i - 1]
        const b = routeNodes[i]
        const c = routeNodes[j]
        const d = routeNodes[j + 1]

        const currentCost = dist[a][b] + dist[c][d]
        const swappedCost = dist[a][c] + dist[b][d]

        if (swappedCost < currentCost - 1e-9) {
          // Reverse segment [i..j]
          let left = i
          let right = j
          while (left < right) {
            const tmp = routeNodes[left]
            routeNodes[left] = routeNodes[right]
            routeNodes[right] = tmp
            left++
            right--
          }
          improved = true
        }
      }
    }
  }

  // Convert back to 0-based stop indices
  return routeNodes.slice(1, routeNodes.length - 1).map(node => node - 1)
}

/**
 * Optimizes delivery stop order starting and ending at `depot`.
 * Automatically uses Held-Karp Bitmask DP for n <= 15 and Nearest Neighbor + 2-Opt for n > 15.
 */
export function solveTSP(depot: Coordinate, selectedOrders: CandidateOrder[]): TSPResult {
  const n = selectedOrders.length

  if (n === 0) {
    return {
      orderedStops: [],
      routePolyline: [[depot.lat, depot.lng]],
      legDistancesKm: [],
      totalDistanceKm: 0,
      algorithmUsed: 'Held-Karp DP',
    }
  }

  const dist = buildDistanceMatrix(depot, selectedOrders)
  const useHeldKarp = n <= HELD_KARP_MAX_STOPS
  const sequenceIndices = useHeldKarp
    ? solveHeldKarp(dist, n)
    : solveNearestNeighbor2Opt(dist, n)

  const orderedStops = sequenceIndices.map(idx => selectedOrders[idx])

  const routePolyline: [number, number][] = [
    [depot.lat, depot.lng],
    ...orderedStops.map(s => [s.lat, s.lng] as [number, number]),
    [depot.lat, depot.lng],
  ]

  const legDistancesKm: number[] = []
  let prevNode = 0
  let totalDistanceKm = 0

  for (const idx of sequenceIndices) {
    const node = idx + 1
    const leg = dist[prevNode][node]
    legDistancesKm.push(leg)
    totalDistanceKm += leg
    prevNode = node
  }
  // Return leg back to depot
  const returnLeg = dist[prevNode][0]
  legDistancesKm.push(returnLeg)
  totalDistanceKm += returnLeg

  return {
    orderedStops,
    routePolyline,
    legDistancesKm,
    totalDistanceKm,
    algorithmUsed: useHeldKarp ? 'Held-Karp DP' : 'Nearest Neighbor + 2-Opt',
  }
}

// ─── 4. Full Pipeline & KPI Calculator ────────────────────────────────────────

function formatMinutesAsClock(totalMinsFromMidnight: number): string {
  const normalized = ((Math.round(totalMinsFromMidnight) % 1440) + 1440) % 1440
  const hours24 = Math.floor(normalized / 60)
  const mins = normalized % 60
  const period = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12
  return `${hours12}:${String(mins).padStart(2, '0')} ${period}`
}

/**
 * Executes the full two-stage optimization pipeline:
 *   Stage 1: 2D 0/1 Knapsack DP (pack highest-benefit subset within weight & volume)
 *   Stage 2: TSP Route Optimization (Held-Karp DP if <= 15 stops, else NN + 2-Opt)
 * Computes all route KPIs, fuel cost, capacity utilizations, and per-stop ETAs.
 */
export function runOptimizationPipeline(
  candidateOrders: CandidateOrder[],
  config: OptimizationConfig
): OptimizationResultSummary {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now()

  const fuelPrice = config.fuelPricePerLitre ?? 96
  const fuelEfficiency = Math.max(1, config.fuelEfficiencyKmPerLitre ?? 10)
  const avgSpeedKmh = Math.max(5, config.avgSpeedKmh ?? 42)
  const stopServiceMins = config.stopServiceMins ?? 12
  const penaltyMultiplier = config.penaltyMultiplier ?? 1.0
  const startMin = config.startTimeMinutesFromMidnight ?? 9 * 60

  const knapsack = solveKnapsack2D(
    config.maxWeight,
    config.maxVolume,
    candidateOrders,
    penaltyMultiplier
  )

  const tsp = solveTSP(config.depot, knapsack.selectedOrders)

  // Compute per-stop ETA & cumulative metrics
  let cumulativeDistance = 0
  let cumulativeMins = 0

  const packedStops: PackedStop[] = tsp.orderedStops.map((stop, idx) => {
    const legKm = tsp.legDistancesKm[idx] ?? 0
    cumulativeDistance += legKm
    const driveMins = (legKm / avgSpeedKmh) * 60
    cumulativeMins += driveMins + (idx === 0 ? 0 : stopServiceMins)

    const roundedEtaMins = Math.round(cumulativeMins)
    return {
      ...stop,
      stopNumber: idx + 1,
      distanceFromPreviousKm: Number(legKm.toFixed(1)),
      cumulativeDistanceKm: Number(cumulativeDistance.toFixed(1)),
      etaMins: roundedEtaMins,
      eta: formatMinutesAsClock(startMin + roundedEtaMins),
    }
  })

  // Add service time of final stop + return leg to depot for total duration
  const returnLegKm = tsp.legDistancesKm[tsp.orderedStops.length] ?? 0
  const finalStopService = tsp.orderedStops.length > 0 ? stopServiceMins : 0
  const returnDriveMins = (returnLegKm / avgSpeedKmh) * 60
  const estimatedDurationMins = Math.round(cumulativeMins + finalStopService + returnDriveMins)

  const totalDistanceKm = Number(tsp.totalDistanceKm.toFixed(1))
  const estimatedFuelCost = Math.round((totalDistanceKm / fuelEfficiency) * fuelPrice)
  const totalValue = Math.round(knapsack.totalValue)
  const penaltySaved = Math.round(knapsack.penaltySaved)
  const grossBenefit = totalValue + penaltySaved
  const totalProfit = grossBenefit - estimatedFuelCost

  const weightUtilizationPct =
    config.maxWeight > 0
      ? Math.min(100, Number(((knapsack.usedWeight / config.maxWeight) * 100).toFixed(1)))
      : 0
  const volumeUtilizationPct =
    config.maxVolume > 0
      ? Math.min(100, Number(((knapsack.usedVolume / config.maxVolume) * 100).toFixed(1)))
      : 0

  const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now()
  const executionTimeMs = Math.max(0.1, Number((endMs - startMs).toFixed(2)))

  return {
    knapsack,
    tsp,
    packedStops,
    rejectedOrders: knapsack.rejectedOrders,
    totalProfit,
    grossBenefit,
    totalValue,
    penaltySaved,
    totalDistanceKm,
    estimatedFuelCost,
    weightUtilizationPct,
    volumeUtilizationPct,
    estimatedDurationMins,
    algorithmUsed: tsp.algorithmUsed,
    algorithmSummary: `2D Knapsack + ${tsp.algorithmUsed}`,
    executionTimeMs,
  }
}
