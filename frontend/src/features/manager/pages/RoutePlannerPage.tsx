import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'
import {
  Zap,
  ChevronDown,
  Package,
  Truck,
  Route,
  CheckSquare,
  Square,
  Cpu,
  Clock,
  Fuel,
  IndianRupee,
  CheckCircle2,
  XCircle,
  Scale,
  Box,
  Sparkles,
  Send,
  Loader2,
  Warehouse,
} from 'lucide-react'
import {
  CandidateOrder,
  Coordinate,
  OptimizationResultSummary,
  PackedStop,
  RejectedOrder,
  TSPSolverAlgorithm,
  runOptimizationPipeline,
} from '../../../utils/dpOptimizer'
import {
  CANDIDATE_ORDERS,
  PLANNER_VEHICLES,
  PlannerVehicle,
  WAREHOUSE_DEPOT,
} from '../managerOptimizationData'
import { useAuth } from '../../../context/AuthContext'
import {
  BackendOptimizationRun,
  BackendOrder,
  BackendVehicle,
  BackendWarehouse,
  extractApiErrorMessage,
  isNetworkError,
  ordersApi,
  runsApi,
  vehiclesApi,
  warehousesApi,
} from '../../../services/api'

// ─── Leaflet Default Icon Fix ─────────────────────────────────────────────────
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

// ─── Custom Map Markers ───────────────────────────────────────────────────────

const depotIcon = L.divIcon({
  html: `
    <div style="
      width: 38px; height: 38px;
      background: linear-gradient(135deg, #1d4ed8, #4338ca);
      border-radius: 12px;
      border: 3px solid #ffffff;
      box-shadow: 0 6px 16px rgba(29, 78, 216, 0.45);
      display: flex; align-items: center; justify-content: center;
      color: #ffffff; font-size: 18px; font-weight: 700;
    ">🏭</div>
  `,
  className: '',
  iconSize: [38, 38],
  iconAnchor: [19, 19],
  popupAnchor: [0, -22],
})

const makeNumberedStopIcon = (stopNumber: number) =>
  L.divIcon({
    html: `
      <div style="
        width: 30px; height: 30px;
        background: linear-gradient(135deg, #16a34a, #15803d);
        border-radius: 9999px;
        border: 2.5px solid #ffffff;
        box-shadow: 0 4px 12px rgba(21, 128, 61, 0.45);
        display: flex; align-items: center; justify-content: center;
        color: #ffffff; font-family: Inter, sans-serif;
        font-size: 12px; font-weight: 800;
      ">${stopNumber}</div>
    `,
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -18],
  })

const makeCandidateIcon = (selected: boolean, rejected: boolean) => {
  const bg = rejected
    ? 'linear-gradient(135deg, #ef4444, #dc2626)'
    : selected
    ? 'linear-gradient(135deg, #2563eb, #1d4ed8)'
    : 'linear-gradient(135deg, #64748b, #475569)'

  return L.divIcon({
    html: `
      <div style="
        width: 24px; height: 24px;
        background: ${bg};
        border-radius: 9999px;
        border: 2px solid #ffffff;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.35);
        display: flex; align-items: center; justify-content: center;
        color: #ffffff; font-size: 10px; font-weight: 700;
      ">${rejected ? '✕' : selected ? '•' : '○'}</div>
    `,
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
  })
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatEtaFromMinutes(etaMinutes: number): string {
  const total = 9 * 60 + Math.round(etaMinutes)
  const norm = ((total % 1440) + 1440) % 1440
  const h24 = Math.floor(norm / 60)
  const m = norm % 60
  const period = h24 >= 12 ? 'PM' : 'AM'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${String(m).padStart(2, '0')} ${period}`
}

function mapRunToSummary(
  run: BackendOptimizationRun,
  depot: Coordinate,
  vehicle: PlannerVehicle,
  candidateOrders: CandidateOrder[]
): OptimizationResultSummary {
  const orderMap = new Map(candidateOrders.map(o => [o.id, o]))
  let cumDist = 0
  const packedStops: PackedStop[] = run.orderedStops.map(stop => {
    cumDist += stop.distanceFromPrevKm
    const orig = orderMap.get(stop.orderId)
    return {
      id: stop.orderId,
      customer: stop.customerName,
      city: stop.trackingCode,
      address: stop.address,
      lat: stop.lat,
      lng: stop.lng,
      weight: stop.weight,
      volume: stop.volume,
      value: stop.value,
      penalty: stop.penalty,
      dueBy: orig?.dueBy ?? '',
      stopNumber: stop.sequence,
      distanceFromPreviousKm: stop.distanceFromPrevKm,
      cumulativeDistanceKm: Number(cumDist.toFixed(1)),
      etaMins: stop.etaMinutes,
      eta: formatEtaFromMinutes(stop.etaMinutes),
    }
  })

  const rejectedOrders: RejectedOrder[] = (run.rejectedOrders ?? []).map(rej => {
    const orig = orderMap.get(rej.orderId)
    return {
      id: rej.orderId,
      customer: rej.customerName,
      city: rej.trackingCode,
      address: orig?.address ?? '',
      lat: orig?.lat ?? depot.lat,
      lng: orig?.lng ?? depot.lng,
      weight: rej.weight,
      volume: rej.volume,
      value: rej.value,
      penalty: rej.penalty,
      dueBy: orig?.dueBy ?? '',
      reason: rej.reason,
    }
  })

  const routePolyline: [number, number][] =
    packedStops.length > 0
      ? [
          [depot.lat, depot.lng],
          ...packedStops.map(s => [s.lat, s.lng] as [number, number]),
          [depot.lat, depot.lng],
        ]
      : [[depot.lat, depot.lng]]

  const usedWeight = packedStops.reduce((s, o) => s + o.weight, 0)
  const usedVolume = packedStops.reduce((s, o) => s + o.volume, 0)

  const tspAlgo: TSPSolverAlgorithm = run.algorithmUsed.includes('Held-Karp')
    ? 'Held-Karp DP'
    : 'Nearest Neighbor + 2-Opt'

  return {
    knapsack: {
      selectedOrders: packedStops,
      rejectedOrders,
      totalBenefit: run.kpis.totalValue + run.kpis.penaltySaved,
      totalValue: run.kpis.totalValue,
      penaltySaved: run.kpis.penaltySaved,
      usedWeight,
      usedVolume,
      dpStatesEvaluated: candidateOrders.length * 8000,
    },
    tsp: {
      orderedStops: packedStops,
      routePolyline,
      legDistancesKm: packedStops.map(s => s.distanceFromPreviousKm),
      totalDistanceKm: run.kpis.distanceKm,
      algorithmUsed: tspAlgo,
    },
    packedStops,
    rejectedOrders,
    totalProfit: run.kpis.profit,
    grossBenefit: run.kpis.totalValue + run.kpis.penaltySaved,
    totalValue: run.kpis.totalValue,
    penaltySaved: run.kpis.penaltySaved,
    totalDistanceKm: run.kpis.distanceKm,
    estimatedFuelCost: run.kpis.fuelCost,
    weightUtilizationPct: run.kpis.weightUtilPct || Number(((usedWeight / Math.max(1, vehicle.maxWeight)) * 100).toFixed(1)),
    volumeUtilizationPct: run.kpis.volumeUtilPct || Number(((usedVolume / Math.max(0.1, vehicle.maxVolume)) * 100).toFixed(1)),
    estimatedDurationMins: run.kpis.estimatedDurationMins,
    algorithmUsed: tspAlgo,
    algorithmSummary: run.algorithmUsed,
    executionTimeMs: run.executionTimeMs,
  }
}

// ─── Route Planner Page ───────────────────────────────────────────────────────

const RoutePlannerPage: React.FC = () => {
  const { apiMode } = useAuth()
  const [warehouses, setWarehouses] = useState<Array<{ id: string; depot: Coordinate }>>([
    { id: 'wh-mumbai-01', depot: WAREHOUSE_DEPOT },
  ])
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('wh-mumbai-01')
  const [vehicles, setVehicles] = useState<PlannerVehicle[]>(PLANNER_VEHICLES)
  const [orders, setOrders] = useState<CandidateOrder[]>(CANDIDATE_ORDERS)
  const [selectedVehicleId, setSelectedVehicleId] = useState(PLANNER_VEHICLES[0].id)
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(
    () => new Set(CANDIDATE_ORDERS.slice(0, 12).map(o => o.id))
  )

  const [loadingData, setLoadingData] = useState(true)
  const [liveBacked, setLiveBacked] = useState(false)
  const [isRunning, setIsRunning] = useState(false)
  const [isCommitting, setIsCommitting] = useState(false)
  const [result, setResult] = useState<OptimizationResultSummary | null>(null)
  const [committedRunId, setCommittedRunId] = useState<string | null>(null)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)

  const notify = useCallback((text: string, error = false) => {
    setToast({ text, error })
    setTimeout(() => setToast(null), 4000)
  }, [])

  const loadPlannerData = useCallback(async () => {
    setLoadingData(true)
    try {
      const [wRes, vRes, oRes] = await Promise.all([
        warehousesApi.list(),
        vehiclesApi.list(),
        ordersApi.list({ status: 'PENDING' }),
      ])

      if (wRes.length > 0 && vRes.length > 0) {
        const mappedWarehouses = wRes.map((w: BackendWarehouse) => ({
          id: w.id,
          depot: {
            lat: typeof w.latitude === 'number' && Number.isFinite(w.latitude) ? w.latitude : WAREHOUSE_DEPOT.lat,
            lng: typeof w.longitude === 'number' && Number.isFinite(w.longitude) ? w.longitude : WAREHOUSE_DEPOT.lng,
            name: `${w.name} (${w.city})`,
          },
        }))
        const mappedVehicles: PlannerVehicle[] = vRes.map((v: BackendVehicle) => {
          const plate = v.vehicleNumber || v.id
          return {
            id: v.id,
            label: `${plate} (${v.type} — ${v.maxWeightKg} kg / ${v.maxVolumeCbm} m³)`,
            truckNumber: plate,
            model: v.type,
            maxWeight: v.maxWeightKg,
            maxVolume: v.maxVolumeCbm,
            fuelEfficiencyKmPerLitre: 11,
          }
        })
        const mappedOrders: CandidateOrder[] = oRes.map((o: BackendOrder) => ({
          id: o.id,
          customer: o.customerName,
          city: o.trackingCode,
          address: o.address,
          lat: o.latitude,
          lng: o.longitude,
          weight: o.weight,
          volume: o.volume,
          value: o.value,
          penalty: o.penalty,
          dueBy: o.dueBy,
        }))

        setWarehouses(mappedWarehouses)
        setSelectedWarehouseId(prev =>
          mappedWarehouses.some(w => w.id === prev) ? prev : mappedWarehouses[0].id
        )
        setVehicles(mappedVehicles)
        setSelectedVehicleId(prev =>
          mappedVehicles.some(v => v.id === prev) ? prev : mappedVehicles[0].id
        )
        setOrders(mappedOrders)
        setSelectedOrderIds(new Set(mappedOrders.map(o => o.id)))
        setLiveBacked(true)
      }
    } catch {
      // Keep Demo Mode mock data
      setLiveBacked(false)
    } finally {
      setLoadingData(false)
    }
  }, [])

  useEffect(() => {
    loadPlannerData()
  }, [loadPlannerData, apiMode])

  const activeDepot = useMemo(
    () => warehouses.find(w => w.id === selectedWarehouseId)?.depot ?? WAREHOUSE_DEPOT,
    [warehouses, selectedWarehouseId]
  )

  const vehicle = useMemo(
    () => vehicles.find(v => v.id === selectedVehicleId) ?? vehicles[0],
    [vehicles, selectedVehicleId]
  )

  const selectedOrdersList = useMemo(
    () => orders.filter(o => selectedOrderIds.has(o.id)),
    [orders, selectedOrderIds]
  )

  const rawSelectedWeight = useMemo(
    () => selectedOrdersList.reduce((sum, o) => sum + o.weight, 0),
    [selectedOrdersList]
  )
  const rawSelectedVolume = useMemo(
    () => selectedOrdersList.reduce((sum, o) => sum + o.volume, 0),
    [selectedOrdersList]
  )

  const exceedsCapacity =
    rawSelectedWeight > vehicle.maxWeight || rawSelectedVolume > vehicle.maxVolume

  const toggleOrder = (id: string) => {
    setSelectedOrderIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
    setResult(null)
    setCommittedRunId(null)
  }

  const handleSelectAll = () => {
    setSelectedOrderIds(new Set(orders.map(o => o.id)))
    setResult(null)
    setCommittedRunId(null)
  }

  const handleClearSelection = () => {
    setSelectedOrderIds(new Set())
    setResult(null)
    setCommittedRunId(null)
  }

  const handleRunOptimization = async () => {
    if (selectedOrdersList.length === 0 || isRunning) return
    setIsRunning(true)
    setCommittedRunId(null)

    if (liveBacked) {
      try {
        const backendRun = await runsApi.optimize({
          warehouseId: selectedWarehouseId,
          vehicleId: vehicle.id,
          orderIds: selectedOrdersList.map(o => o.id),
          fuelPricePerLitre: 96,
          penaltyMultiplier: 1.0,
          commitDispatch: false,
        })
        setResult(mapRunToSummary(backendRun, activeDepot, vehicle, orders))
        setIsRunning(false)
        return
      } catch (err) {
        if (!isNetworkError(err)) {
          notify(extractApiErrorMessage(err, 'Optimization failed.'), true)
          setIsRunning(false)
          return
        }
      }
    }

    await new Promise(resolve => setTimeout(resolve, 250))
    const output = runOptimizationPipeline(selectedOrdersList, {
      depot: activeDepot,
      maxWeight: vehicle.maxWeight,
      maxVolume: vehicle.maxVolume,
      fuelPricePerLitre: 96,
      fuelEfficiencyKmPerLitre: vehicle.fuelEfficiencyKmPerLitre,
      avgSpeedKmh: 38,
      stopServiceMins: 12,
      penaltyMultiplier: 1.0,
    })

    setResult(output)
    setIsRunning(false)
  }

  const handleCommitDispatch = async () => {
    if (!result || result.packedStops.length === 0 || isCommitting) return
    setIsCommitting(true)

    if (liveBacked) {
      try {
        const dispatchedRun = await runsApi.optimize({
          warehouseId: selectedWarehouseId,
          vehicleId: vehicle.id,
          orderIds: selectedOrdersList.map(o => o.id),
          fuelPricePerLitre: 96,
          penaltyMultiplier: 1.0,
          commitDispatch: true,
        })
        setResult(mapRunToSummary(dispatchedRun, activeDepot, vehicle, orders))
        setCommittedRunId(dispatchedRun.id)
        notify(
          `Dispatched ${dispatchedRun.orderedStops.length} orders on ${vehicle.truckNumber} (Run #${dispatchedRun.id.slice(-6)}).`
        )
        await loadPlannerData()
      } catch (err) {
        if (!isNetworkError(err)) {
          notify(extractApiErrorMessage(err, 'Commit & dispatch failed.'), true)
        }
      } finally {
        setIsCommitting(false)
      }
      return
    }

    await new Promise(resolve => setTimeout(resolve, 300))
    setCommittedRunId(`demo-run-${Date.now()}`)
    notify(`Route committed for ${vehicle.truckNumber} (Demo Mode).`)
    setIsCommitting(false)
  }

  const packedById = useMemo(() => {
    const map = new Map<string, PackedStop>()
    result?.packedStops.forEach(stop => map.set(stop.id, stop))
    return map
  }, [result])

  const rejectedById = useMemo(() => {
    const map = new Map<string, RejectedOrder>()
    result?.rejectedOrders.forEach(rej => map.set(rej.id, rej))
    return map
  }, [result])

  return (
    <div className="space-y-6 max-w-[1440px]">
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-[6000] px-4 py-3 rounded-2xl shadow-2xl border text-sm font-semibold ${
            toast.error
              ? 'bg-red-950 text-red-100 border-red-500/40'
              : 'bg-slate-900 text-white border-emerald-500/40'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            DP Route Planner & Cargo Optimizer
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            2D 0/1 Knapsack maximizes packed order value + SLA penalties, followed by Held-Karp TSP DP (≤ 15 stops) or Nearest Neighbor + 2-Opt.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSelectAll}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Select All ({orders.length})
          </button>
          <button
            type="button"
            onClick={handleClearSelection}
            className="px-3 py-2 text-xs font-semibold rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 transition-colors"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Main Split Grid: Controls (Left) + Map (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 lg:min-h-[600px]">
        {/* Left Panel: Warehouse, Vehicle & Orders */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden max-h-[640px]">
          <div className="p-4 border-b border-slate-100 space-y-3">
            {warehouses.length > 1 && (
              <div>
                <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Warehouse className="w-3.5 h-3.5 text-blue-600" />
                  Origin Depot
                </h3>
                <select
                  value={selectedWarehouseId}
                  onChange={e => {
                    setSelectedWarehouseId(e.target.value)
                    setResult(null)
                    setCommittedRunId(null)
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 bg-slate-50"
                >
                  {warehouses.map(w => (
                    <option key={w.id} value={w.id}>
                      {w.depot.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-600" />
              Select Dispatch Vehicle
            </h3>

            <div className="relative">
              <select
                id="planner-vehicle-select"
                value={selectedVehicleId}
                onChange={e => {
                  setSelectedVehicleId(e.target.value)
                  setResult(null)
                  setCommittedRunId(null)
                }}
                className="w-full pl-3 pr-8 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none"
              >
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 pointer-events-none" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                <p className="text-slate-500 mb-0.5">Max Weight</p>
                <p className="font-bold text-slate-800">{vehicle.maxWeight} kg</p>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs">
                <p className="text-slate-500 mb-0.5">Max Volume</p>
                <p className="font-bold text-slate-800">{vehicle.maxVolume} m³</p>
              </div>
            </div>
          </div>

          {/* Pending Candidate Orders */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-600" />
                Candidate Orders ({selectedOrderIds.size}/{orders.length})
              </h3>
              {loadingData ? (
                <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
              ) : (
                <span className="text-[11px] font-medium text-slate-500">Value + SLA Penalty</span>
              )}
            </div>

            {orders.length === 0 && !loadingData && (
              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-600">
                No <span className="font-semibold">PENDING</span> orders available in MongoDB. Create or reset orders in Orders Management to optimize a route.
              </div>
            )}

            {orders.map(order => {
              const isSelected = selectedOrderIds.has(order.id)
              const packed = packedById.get(order.id)
              const rejected = rejectedById.get(order.id)

              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => toggleOrder(order.id)}
                  className={`w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-all duration-150 ${
                    packed
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : rejected
                      ? 'bg-red-50/60 border-red-200'
                      : isSelected
                      ? 'bg-blue-50/70 border-blue-300'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {isSelected ? (
                    <CheckSquare className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold text-blue-700">
                        {order.city}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {packed && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                            Stop #{packed.stopNumber}
                          </span>
                        )}
                        {rejected && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700 border border-red-200">
                            Rejected
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-sm font-semibold text-slate-800 truncate mt-0.5">
                      {order.customer}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-600">
                      <span>{order.weight} kg</span>
                      <span>{order.volume} m³</span>
                      <span className="font-semibold text-emerald-700">
                        ₹{order.value.toLocaleString()}
                      </span>
                      <span className="text-amber-700 font-medium">
                        +₹{order.penalty.toLocaleString()} SLA
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Footer Summary & Run Button */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-3">
            {selectedOrdersList.length > 0 && (
              <div
                className={`p-3 rounded-xl text-xs space-y-1.5 border ${
                  exceedsCapacity
                    ? 'bg-amber-50 border-amber-200'
                    : 'bg-blue-50 border-blue-100'
                }`}
              >
                <div className="flex items-center justify-between font-semibold text-slate-800">
                  <span>{selectedOrdersList.length} candidate orders selected</span>
                  <span>
                    {rawSelectedWeight.toFixed(0)} kg · {rawSelectedVolume.toFixed(2)} m³
                  </span>
                </div>
                {exceedsCapacity && (
                  <p className="text-amber-800 font-medium">
                    Exceeds truck limits — 2D Knapsack DP will pack the highest-benefit subset.
                  </p>
                )}
              </div>
            )}

            <button
              id="run-dp-optimization-btn"
              type="button"
              onClick={handleRunOptimization}
              disabled={selectedOrdersList.length === 0 || isRunning}
              className={`w-full flex items-center justify-center gap-2 py-3 font-bold text-sm rounded-xl transition-all duration-200 ${
                selectedOrdersList.length === 0
                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  : isRunning
                  ? 'bg-blue-500 text-white cursor-wait'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-500/25 active:scale-[0.99]'
              }`}
            >
              {isRunning ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Solving Knapsack + TSP…
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Run Optimization
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Panel: Live Leaflet Map */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden relative min-h-[440px] lg:min-h-[600px]">
          <div className="absolute top-3 right-3 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-md flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                result ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'
              }`}
            />
            {result
              ? `Optimized Sequence: ${result.packedStops.length} Stops · ${result.totalDistanceKm} km`
              : activeDepot.name ?? 'Hub Dispatch Map'}
          </div>

          <div className="relative z-0 w-full h-full min-h-[440px] lg:min-h-[600px]">
            <MapContainer
              center={[activeDepot.lat, activeDepot.lng]}
              zoom={10}
              style={{ height: '100%', width: '100%', minHeight: '440px' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* Warehouse Depot Marker */}
              <Marker position={[activeDepot.lat, activeDepot.lng]} icon={depotIcon}>
                <Popup>
                  <div className="text-sm">
                    <strong className="text-blue-700">🏭 Warehouse Depot (Start & Return)</strong>
                    <p className="text-slate-700 mt-1">{activeDepot.name}</p>
                    <p className="text-xs text-slate-500">
                      {Number(activeDepot?.lat ?? WAREHOUSE_DEPOT.lat).toFixed(4)}°N,{' '}
                      {Number(activeDepot?.lng ?? WAREHOUSE_DEPOT.lng).toFixed(4)}°E
                    </p>
                  </div>
                </Popup>
              </Marker>

              {/* Candidate / Sequence Markers */}
              {orders.length === 0 && !loadingData && (
              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-600">
                No <span className="font-semibold">PENDING</span> orders available in MongoDB. Create or reset orders in Orders Management to optimize a route.
              </div>
            )}

            {orders.map(order => {
                const packed = packedById.get(order.id)
                const rejected = rejectedById.get(order.id)
                const isSelected = selectedOrderIds.has(order.id)

                return (
                  <Marker
                    key={order.id}
                    position={[order.lat, order.lng]}
                    icon={
                      packed
                        ? makeNumberedStopIcon(packed.stopNumber)
                        : makeCandidateIcon(isSelected, Boolean(rejected))
                    }
                  >
                    <Popup>
                      <div className="text-sm space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-slate-900">{order.customer}</strong>
                          {packed && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                              Stop #{packed.stopNumber}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600">
                          {order.city} · {order.address}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.weight} kg · {order.volume} m³ · Value ₹{order.value.toLocaleString()}
                        </p>
                        {packed && (
                          <p className="text-xs font-semibold text-emerald-700">
                            ETA: {packed.eta} ({packed.distanceFromPreviousKm} km leg)
                          </p>
                        )}
                        {rejected && (
                          <p className="text-xs font-semibold text-red-600">
                            Rejected: {rejected.reason}
                          </p>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                )
              })}

              {/* TSP Polyline connecting Depot -> Stop 1 -> ... -> Stop N -> Depot */}
              {result && result.tsp.routePolyline.length > 2 && (
                <Polyline
                  positions={result.tsp.routePolyline}
                  pathOptions={{
                    color: '#2563eb',
                    weight: 4,
                    opacity: 0.85,
                    dashArray: '8, 6',
                  }}
                />
              )}
            </MapContainer>
          </div>
        </div>
      </div>

      {/* ─── Optimization Results Panel ─────────────────────────────────────── */}
      {result && (
        <section
          id="optimization-results-panel"
          className="space-y-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm"
        >
          {/* Algorithm Badge, Timing & Commit Button */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Optimization Results Panel</h2>
                <p className="text-xs text-slate-600">
                  {liveBacked ? 'Computed by Java Spring Boot DP Engine' : 'Computed by Client DP Engine (Demo Mode)'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                id="algorithm-used-badge"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {result.algorithmSummary}
              </span>
              <span
                id="execution-time-badge"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200"
              >
                <Clock className="w-3.5 h-3.5" />
                {result.executionTimeMs} ms
              </span>

              <button
                id="commit-dispatch-btn"
                type="button"
                disabled={isCommitting || result.packedStops.length === 0 || Boolean(committedRunId)}
                onClick={handleCommitDispatch}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  committedRunId
                    ? 'bg-emerald-600 text-white cursor-default'
                    : 'bg-slate-900 hover:bg-slate-800 text-white shadow-md active:scale-95 disabled:opacity-50'
                }`}
              >
                {isCommitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Dispatching…
                  </>
                ) : committedRunId ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Dispatched ✓
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    Commit & Dispatch Route
                  </>
                )}
              </button>
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Order Value + Penalty Saved</span>
                <IndianRupee className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">
                ₹{result.grossBenefit.toLocaleString()}
              </p>
              <p className="text-xs text-slate-600">
                ₹{result.totalValue.toLocaleString()} value + ₹{result.penaltySaved.toLocaleString()} SLA saved
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Capacity Utilization</span>
                <Scale className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 font-medium">
                    Weight ({result.knapsack.usedWeight.toFixed(0)}/{vehicle.maxWeight} kg)
                  </span>
                  <span className="font-bold text-slate-900">{result.weightUtilizationPct}%</span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all duration-500"
                    style={{ width: `${result.weightUtilizationPct}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-slate-600 font-medium">
                    Volume ({result.knapsack.usedVolume.toFixed(2)}/{vehicle.maxVolume} m³)
                  </span>
                  <span className="font-bold text-slate-900">{result.volumeUtilizationPct}%</span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${result.volumeUtilizationPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Total Route Distance</span>
                <Route className="w-4 h-4 text-violet-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{result.totalDistanceKm} km</p>
              <p className="text-xs text-slate-600">
                Round-trip ({result.packedStops.length} drops) · ~{result.estimatedDurationMins} mins
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Estimated Fuel Cost</span>
                <Fuel className="w-4 h-4 text-amber-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">
                ₹{result.estimatedFuelCost.toLocaleString()}
              </p>
              <p className="text-xs font-semibold text-emerald-700">
                Net Profit: ₹{result.totalProfit.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Visual Split: Packed Orders vs. Rejected Orders */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="border border-emerald-200 bg-emerald-50/40 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Packed Orders — TSP Sequence ({result.packedStops.length})
                </h3>
                <span className="text-xs font-semibold text-emerald-700">Start 09:00 AM</span>
              </div>

              {result.packedStops.length === 0 ? (
                <p className="text-xs text-slate-600 py-4 text-center">
                  No orders fit within the selected vehicle capacity.
                </p>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {result.packedStops.map(stop => (
                    <div
                      key={stop.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white border border-emerald-200/80 shadow-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-emerald-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
                          #{stop.stopNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono font-bold text-emerald-800">
                              {stop.city}
                            </span>
                            <span className="text-sm font-semibold text-slate-800 truncate">
                              {stop.customer}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 truncate">
                            {stop.address} · {stop.weight} kg · {stop.volume} m³ · +{stop.distanceFromPreviousKm} km leg
                          </p>
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <span className="inline-block px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">
                          ETA {stop.eta}
                        </span>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          ₹{(stop.value + stop.penalty).toLocaleString()} benefit
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-red-200 bg-red-50/40 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-red-900 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-red-600" />
                  Rejected / Deferred Orders ({result.rejectedOrders.length})
                </h3>
                <span className="text-xs font-medium text-red-700">Held for next dispatch</span>
              </div>

              {result.rejectedOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Box className="w-8 h-8 text-emerald-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-800">All selected orders were packed!</p>
                  <p className="text-xs text-slate-600 mt-0.5">0 orders deferred for capacity limits.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {result.rejectedOrders.map(rej => (
                    <div
                      key={rej.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/90 border border-red-200/80"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-red-700">{rej.city}</span>
                          <span className="text-sm font-semibold text-slate-800 truncate">{rej.customer}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {rej.weight} kg · {rej.volume} m³ · ₹{rej.value.toLocaleString()}
                        </p>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg bg-red-100 text-red-800 text-[11px] font-semibold border border-red-200 flex-shrink-0">
                        {rej.reason}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

export default RoutePlannerPage
