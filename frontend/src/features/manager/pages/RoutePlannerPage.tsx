import React, { useMemo, useState } from 'react'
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
} from 'lucide-react'
import {
  OptimizationResultSummary,
  PackedStop,
  RejectedOrder,
  runOptimizationPipeline,
} from '../../../utils/dpOptimizer'
import {
  CANDIDATE_ORDERS,
  PLANNER_VEHICLES,
  WAREHOUSE_DEPOT,
} from '../managerOptimizationData'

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

// ─── Route Planner Page ───────────────────────────────────────────────────────

const RoutePlannerPage: React.FC = () => {
  const [selectedVehicleId, setSelectedVehicleId] = useState(PLANNER_VEHICLES[0].id)
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(
    () => new Set(CANDIDATE_ORDERS.slice(0, 12).map(o => o.id))
  )
  const [isRunning, setIsRunning] = useState(false)
  const [result, setResult] = useState<OptimizationResultSummary | null>(null)

  const vehicle = useMemo(
    () => PLANNER_VEHICLES.find(v => v.id === selectedVehicleId) ?? PLANNER_VEHICLES[0],
    [selectedVehicleId]
  )

  const selectedOrdersList = useMemo(
    () => CANDIDATE_ORDERS.filter(o => selectedOrderIds.has(o.id)),
    [selectedOrderIds]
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
  }

  const handleSelectAll = () => {
    setSelectedOrderIds(new Set(CANDIDATE_ORDERS.map(o => o.id)))
    setResult(null)
  }

  const handleClearSelection = () => {
    setSelectedOrderIds(new Set())
    setResult(null)
  }

  const handleRunOptimization = async () => {
    if (selectedOrdersList.length === 0 || isRunning) return
    setIsRunning(true)

    // Brief UI processing state so the user sees live feedback before DP completes
    await new Promise(resolve => setTimeout(resolve, 250))

    const output = runOptimizationPipeline(selectedOrdersList, {
      depot: WAREHOUSE_DEPOT,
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

  // Lookup helpers for map markers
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
            Select All ({CANDIDATE_ORDERS.length})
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
        {/* Left Panel: Vehicle & Orders */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden max-h-[640px]">
          <div className="p-4 border-b border-slate-100 space-y-3">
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
                }}
                className="w-full pl-3 pr-8 py-2.5 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 appearance-none"
              >
                {PLANNER_VEHICLES.map(v => (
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
                Candidate Orders ({selectedOrderIds.size}/{CANDIDATE_ORDERS.length})
              </h3>
              <span className="text-[11px] font-medium text-slate-500">
                Value + SLA Penalty
              </span>
            </div>

            {CANDIDATE_ORDERS.map(order => {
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
                        {order.id}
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
                        <span className="text-xs text-slate-500">{order.city}</span>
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
              : 'Mumbai Hub Dispatch Map'}
          </div>

          <div className="relative z-0 w-full h-full min-h-[440px] lg:min-h-[600px]">
            <MapContainer
              center={[WAREHOUSE_DEPOT.lat, WAREHOUSE_DEPOT.lng]}
              zoom={10}
              style={{ height: '100%', width: '100%', minHeight: '440px' }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* Warehouse Depot Marker */}
              <Marker position={[WAREHOUSE_DEPOT.lat, WAREHOUSE_DEPOT.lng]} icon={depotIcon}>
                <Popup>
                  <div className="text-sm">
                    <strong className="text-blue-700">🏭 Warehouse Depot (Start & Return)</strong>
                    <p className="text-slate-700 mt-1">{WAREHOUSE_DEPOT.name}</p>
                    <p className="text-xs text-slate-500">
                      {WAREHOUSE_DEPOT.lat.toFixed(4)}°N, {WAREHOUSE_DEPOT.lng.toFixed(4)}°E
                    </p>
                  </div>
                </Popup>
              </Marker>

              {/* Candidate / Sequence Markers */}
              {CANDIDATE_ORDERS.map(order => {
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
                          {order.id} · {order.city}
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
          {/* Algorithm Badge & Timing Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Optimization Results Panel
                </h2>
                <p className="text-xs text-slate-600">
                  Evaluated {result.knapsack.dpStatesEvaluated.toLocaleString()} Knapsack states & exact geodesic distances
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
            </div>
          </div>

          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {/* Value + Penalty Saved */}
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

            {/* Weight & Volume Utilization Bars */}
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

            {/* Total Distance */}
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

            {/* Estimated Fuel Cost & Net Profit */}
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
            {/* Packed Orders */}
            <div className="border border-emerald-200 bg-emerald-50/40 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Packed Orders — TSP Sequence ({result.packedStops.length})
                </h3>
                <span className="text-xs font-semibold text-emerald-700">
                  Start 09:00 AM
                </span>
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
                              {stop.id}
                            </span>
                            <span className="text-sm font-semibold text-slate-800 truncate">
                              {stop.customer}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 truncate">
                            {stop.city} · {stop.weight} kg · {stop.volume} m³ · +{stop.distanceFromPreviousKm} km leg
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

            {/* Rejected Orders */}
            <div className="border border-red-200 bg-red-50/40 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-red-900 flex items-center gap-2">
                  <XCircle className="w-4 h-4 text-red-600" />
                  Rejected / Deferred Orders ({result.rejectedOrders.length})
                </h3>
                <span className="text-xs font-medium text-red-700">
                  Held for next dispatch
                </span>
              </div>

              {result.rejectedOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Box className="w-8 h-8 text-emerald-500 mb-2" />
                  <p className="text-sm font-semibold text-slate-800">
                    All selected orders were packed!
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    0 orders deferred for capacity limits.
                  </p>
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
                          <span className="text-xs font-mono font-bold text-red-700">
                            {rej.id}
                          </span>
                          <span className="text-sm font-semibold text-slate-800 truncate">
                            {rej.customer}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {rej.city} · {rej.weight} kg · {rej.volume} m³ · ₹{rej.value.toLocaleString()}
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
