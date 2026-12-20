import type { Order, Vehicle, OptimizationParams, OptimizationResult, RouteStop } from "./types"

// Dynamic Programming Knapsack Algorithm for Order Selection
export class KnapsackOptimizer {
  static optimize(
    orders: Order[],
    vehicle: Vehicle,
    params: OptimizationParams,
  ): { selectedOrders: Order[]; totalValue: number; totalWeight: number; totalVolume: number } {
    const n = orders.length
    const maxWeight = Math.floor(vehicle.maxWeight)
    const maxVolume = Math.floor(vehicle.maxVolume * 10) // Scale for precision

    // 3D DP table: [order][weight][volume]
    const dp: number[][][] = Array(n + 1)
      .fill(null)
      .map(() =>
        Array(maxWeight + 1)
          .fill(null)
          .map(() => Array(maxVolume + 1).fill(0)),
      )

    // Calculate weighted value for each order
    const getOrderValue = (order: Order): number => {
      let value = order.value * params.priorityWeights.value

      // Priority multiplier
      const priorityMultiplier = {
        urgent: 2.0,
        high: 1.5,
        medium: 1.0,
        low: 0.7,
      }[order.priority]

      value *= priorityMultiplier * params.priorityWeights.priority

      // Time window bonus
      if (order.timeWindow && params.priorityWeights.timeWindow > 0) {
        value *= 1 + params.priorityWeights.timeWindow * 0.1
      }

      return Math.floor(value)
    }

    // Fill DP table
    for (let i = 1; i <= n; i++) {
      const order = orders[i - 1]
      const orderWeight = Math.floor(order.weight)
      const orderVolume = Math.floor(order.volume * 10)
      const orderValue = getOrderValue(order)

      for (let w = 0; w <= maxWeight; w++) {
        for (let v = 0; v <= maxVolume; v++) {
          // Don't include current order
          dp[i][w][v] = dp[i - 1][w][v]

          // Include current order if it fits
          if (w >= orderWeight && v >= orderVolume) {
            const includeValue = dp[i - 1][w - orderWeight][v - orderVolume] + orderValue
            dp[i][w][v] = Math.max(dp[i][w][v], includeValue)
          }
        }
      }
    }

    // Backtrack to find selected orders
    const selectedOrders: Order[] = []
    let w = maxWeight
    let v = maxVolume

    for (let i = n; i > 0; i--) {
      if (dp[i][w][v] !== dp[i - 1][w][v]) {
        const order = orders[i - 1]
        selectedOrders.push(order)
        w -= Math.floor(order.weight)
        v -= Math.floor(order.volume * 10)
      }
    }

    const totalValue = selectedOrders.reduce((sum, order) => sum + order.value, 0)
    const totalWeight = selectedOrders.reduce((sum, order) => sum + order.weight, 0)
    const totalVolume = selectedOrders.reduce((sum, order) => sum + order.volume, 0)

    return { selectedOrders, totalValue, totalWeight, totalVolume }
  }
}

// Traveling Salesman Problem solver using Dynamic Programming (Held-Karp)
export class TSPOptimizer {
  private static calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371 // Earth's radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  static optimizeRoute(
    orders: Order[],
    depotLat = 40.7128,
    depotLon = -74.006,
  ): {
    route: RouteStop[]
    totalDistance: number
    totalDuration: number
  } {
    if (orders.length === 0) {
      return { route: [], totalDistance: 0, totalDuration: 0 }
    }

    if (orders.length === 1) {
      const distance =
        this.calculateDistance(depotLat, depotLon, orders[0].customer!.latitude, orders[0].customer!.longitude) * 2
      return {
        route: [
          {
            id: `stop-1`,
            runId: "temp",
            orderId: orders[0].id,
            sequence: 1,
            estimatedArrival: new Date(Date.now() + 30 * 60 * 1000),
            status: "pending" as const,
            order: orders[0],
          },
        ],
        totalDistance: distance,
        totalDuration: Math.ceil(distance * 2 + 15), // 2 min/km + 15 min service time
      }
    }

    // For larger problems, use nearest neighbor heuristic with 2-opt improvement
    return this.nearestNeighborWithTwoOpt(orders, depotLat, depotLon)
  }

  private static nearestNeighborWithTwoOpt(
    orders: Order[],
    depotLat: number,
    depotLon: number,
  ): {
    route: RouteStop[]
    totalDistance: number
    totalDuration: number
  } {
    const n = orders.length
    const distances: number[][] = Array(n + 1)
      .fill(null)
      .map(() => Array(n + 1).fill(0))

    // Calculate distance matrix (including depot as index 0)
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        if (i === j) continue

        const lat1 = i === 0 ? depotLat : orders[i - 1].customer!.latitude
        const lon1 = i === 0 ? depotLon : orders[i - 1].customer!.longitude
        const lat2 = j === 0 ? depotLat : orders[j - 1].customer!.latitude
        const lon2 = j === 0 ? depotLon : orders[j - 1].customer!.longitude

        distances[i][j] = this.calculateDistance(lat1, lon1, lat2, lon2)
      }
    }

    // Nearest neighbor construction
    const visited = new Set<number>()
    const tour: number[] = [0] // Start at depot
    visited.add(0)

    let current = 0
    while (visited.size < n + 1) {
      let nearest = -1
      let nearestDistance = Number.POSITIVE_INFINITY

      for (let i = 1; i <= n; i++) {
        if (!visited.has(i) && distances[current][i] < nearestDistance) {
          nearest = i
          nearestDistance = distances[current][i]
        }
      }

      if (nearest !== -1) {
        tour.push(nearest)
        visited.add(nearest)
        current = nearest
      }
    }

    tour.push(0) // Return to depot

    // 2-opt improvement
    let improved = true
    while (improved) {
      improved = false

      for (let i = 1; i < tour.length - 2; i++) {
        for (let j = i + 1; j < tour.length - 1; j++) {
          const currentDistance = distances[tour[i - 1]][tour[i]] + distances[tour[j]][tour[j + 1]]
          const newDistance = distances[tour[i - 1]][tour[j]] + distances[tour[i]][tour[j + 1]]

          if (newDistance < currentDistance) {
            // Reverse the segment between i and j
            const segment = tour.slice(i, j + 1).reverse()
            tour.splice(i, j - i + 1, ...segment)
            improved = true
          }
        }
      }
    }

    // Convert to route stops
    const route: RouteStop[] = []
    let totalDistance = 0
    let currentTime = new Date()

    for (let i = 1; i < tour.length - 1; i++) {
      const orderIndex = tour[i] - 1
      const order = orders[orderIndex]

      // Add travel time
      const travelDistance = distances[tour[i - 1]][tour[i]]
      const travelTime = Math.ceil(travelDistance * 2) // 2 minutes per km
      currentTime = new Date(currentTime.getTime() + travelTime * 60 * 1000)

      route.push({
        id: `stop-${i}`,
        runId: "temp",
        orderId: order.id,
        sequence: i,
        estimatedArrival: new Date(currentTime),
        status: "pending" as const,
        order,
      })

      // Add service time
      currentTime = new Date(currentTime.getTime() + 15 * 60 * 1000) // 15 min service
      totalDistance += travelDistance
    }

    // Add return to depot distance
    totalDistance += distances[tour[tour.length - 2]][0]

    const totalDuration = Math.ceil(totalDistance * 2 + route.length * 15) // Travel + service time

    return { route, totalDistance, totalDuration }
  }
}

// Main optimization engine
export class OptimizationEngine {
  static async optimize(orders: Order[], vehicle: Vehicle, params: OptimizationParams): Promise<OptimizationResult> {
    // Step 1: Filter orders by delivery date and constraints
    const eligibleOrders = orders.filter((order) => {
      const deliveryDate = new Date(order.deliveryDate)
      const targetDate = new Date(params.deliveryDate)
      return deliveryDate.toDateString() === targetDate.toDateString() && order.status === "pending"
    })

    // Step 2: Apply knapsack optimization for order selection
    const knapsackResult = KnapsackOptimizer.optimize(eligibleOrders, vehicle, params)

    // Step 3: Apply TSP optimization for route planning
    const tspResult = TSPOptimizer.optimizeRoute(knapsackResult.selectedOrders)

    // Step 4: Calculate costs and metrics
    const utilizationRate = (knapsackResult.totalWeight / vehicle.maxWeight) * 100
    const estimatedCost = tspResult.totalDistance * vehicle.costPerKm

    return {
      selectedOrders: knapsackResult.selectedOrders,
      totalValue: knapsackResult.totalValue,
      totalWeight: knapsackResult.totalWeight,
      totalVolume: knapsackResult.totalVolume,
      utilizationRate,
      route: tspResult.route,
      totalDistance: tspResult.totalDistance,
      totalDuration: tspResult.totalDuration,
      estimatedCost,
    }
  }

  // Batch optimization for multiple vehicles
  static async optimizeBatch(
    orders: Order[],
    vehicles: Vehicle[],
    params: OptimizationParams,
  ): Promise<OptimizationResult[]> {
    const results: OptimizationResult[] = []
    const remainingOrders = [...orders]

    // Sort vehicles by efficiency (capacity/cost ratio)
    const sortedVehicles = vehicles
      .filter((v) => v.isActive)
      .sort((a, b) => {
        const efficiencyA = (a.maxWeight + a.maxVolume) / a.costPerKm
        const efficiencyB = (b.maxWeight + b.maxVolume) / b.costPerKm
        return efficiencyB - efficiencyA
      })

    for (const vehicle of sortedVehicles) {
      if (remainingOrders.length === 0) break

      const result = await this.optimize(remainingOrders, vehicle, params)

      if (result.selectedOrders.length > 0) {
        results.push(result)

        // Remove selected orders from remaining orders
        const selectedIds = new Set(result.selectedOrders.map((o) => o.id))
        remainingOrders.splice(0, remainingOrders.length, ...remainingOrders.filter((o) => !selectedIds.has(o.id)))
      }
    }

    return results
  }
}

// Optimization simulation for testing different scenarios
export class OptimizationSimulator {
  static simulateScenarios(
    orders: Order[],
    vehicle: Vehicle,
    baseParams: OptimizationParams,
  ): Array<{
    scenario: string
    params: OptimizationParams
    result: Promise<OptimizationResult>
  }> {
    const scenarios = [
      {
        scenario: "Value Optimized",
        params: { ...baseParams, priorityWeights: { value: 1.0, priority: 0.3, timeWindow: 0.1 } },
      },
      {
        scenario: "Priority Focused",
        params: { ...baseParams, priorityWeights: { value: 0.5, priority: 1.0, timeWindow: 0.2 } },
      },
      {
        scenario: "Time Window Strict",
        params: { ...baseParams, priorityWeights: { value: 0.6, priority: 0.4, timeWindow: 1.0 } },
      },
      {
        scenario: "Balanced",
        params: { ...baseParams, priorityWeights: { value: 0.7, priority: 0.7, timeWindow: 0.6 } },
      },
    ]

    return scenarios.map((scenario) => ({
      ...scenario,
      result: OptimizationEngine.optimize(orders, vehicle, scenario.params),
    }))
  }
}
