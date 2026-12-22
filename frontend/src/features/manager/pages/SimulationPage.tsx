import React, { useEffect, useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import {
  Sliders,
  RotateCcw,
  BookmarkPlus,
  TrendingUp,
  TrendingDown,
  Minus,
  Truck,
  Fuel,
  Scale,
  Box,
  AlertTriangle,
  Cpu,
  Trash2,
  CheckCircle2,
  Loader2,
} from 'lucide-react'
import { runOptimizationPipeline } from '../../../utils/dpOptimizer'
import {
  CANDIDATE_ORDERS,
  PLANNER_VEHICLES,
  PlannerVehicle,
  WAREHOUSE_DEPOT,
} from '../managerOptimizationData'
import { useAuth } from '../../../context/AuthContext'
import {
  BackendOptimizationKpis,
  BackendSimulationComparison,
  BackendSimulationSnapshot,
  BackendVehicle,
  extractApiErrorMessage,
  isNetworkError,
  simulationsApi,
  vehiclesApi,
  warehousesApi,
} from '../../../services/api'

interface SimulationSnapshotView {
  id: string
  createdAt: string
  vehicleLabel: string
  weightDeltaPct: number
  volumeDeltaPct: number
  fuelPrice: number
  penaltyMultiplier: number
  baselineProfit: number
  simulatedProfit: number
  profitDelta: number
  ordersDelta: number
  utilizationDelta: number
  packedCount: number
  algorithmUsed: string
}

const BASELINE_FUEL_PRICE = 96
const BASELINE_PENALTY_MULT = 1.0

const ComparisonTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-3 text-xs">
      <p className="font-bold text-slate-800 mb-1.5">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-600 font-medium">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: entry.fill }}
            />
            {entry.name}
          </span>
          <span className="font-bold text-slate-900">
            ₹{Number(entry.value).toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  )
}

const DeltaBadge: React.FC<{
  delta: number
  unit?: string
  prefix?: string
  invertGood?: boolean
}> = ({ delta, unit = '', prefix = '', invertGood = false }) => {
  const rounded = Number(delta.toFixed(1))
  if (rounded === 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
        <Minus className="w-3 h-3" />
        0{unit}
      </span>
    )
  }

  const isPositive = rounded > 0
  const isGood = invertGood ? !isPositive : isPositive

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border ${
        isGood
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-red-50 text-red-700 border-red-200'
      }`}
    >
      {isPositive ? (
        <TrendingUp className="w-3 h-3" />
      ) : (
        <TrendingDown className="w-3 h-3" />
      )}
      {isPositive ? '+' : ''}
      {prefix}
      {Math.abs(rounded) >= 1000
        ? `${rounded < 0 ? '-' : ''}${Math.abs(Math.round(rounded)).toLocaleString()}`
        : rounded}
      {unit}
    </span>
  )
}

function mapSnapshotToView(s: BackendSimulationSnapshot): SimulationSnapshotView {
  const bUtil = (s.baselineKpis.weightUtilPct + s.baselineKpis.volumeUtilPct) / 2
  const sUtil = (s.simulatedKpis.weightUtilPct + s.simulatedKpis.volumeUtilPct) / 2
  return {
    id: s.id,
    createdAt: s.createdAt
      ? new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : 'Saved',
    vehicleLabel: s.name,
    weightDeltaPct: s.weightDeltaPct,
    volumeDeltaPct: s.volumeDeltaPct,
    fuelPrice: s.fuelPricePerLitre,
    penaltyMultiplier: s.penaltyMultiplier,
    baselineProfit: s.baselineKpis.profit,
    simulatedProfit: s.simulatedKpis.profit,
    profitDelta: s.simulatedKpis.profit - s.baselineKpis.profit,
    ordersDelta: s.simulatedKpis.packedCount - s.baselineKpis.packedCount,
    utilizationDelta: Number((sUtil - bUtil).toFixed(1)),
    packedCount: s.simulatedKpis.packedCount,
    algorithmUsed: s.simulatedKpis.packedCount > 15 ? 'NN + 2-Opt' : 'Held-Karp DP',
  }
}

const SimulationPage: React.FC = () => {
  const { apiMode } = useAuth()
  const [warehouseId, setWarehouseId] = useState('wh-mumbai-01')
  const [vehicles, setVehicles] = useState<PlannerVehicle[]>(PLANNER_VEHICLES)
  const [selectedVehicleId, setSelectedVehicleId] = useState(PLANNER_VEHICLES[0].id)

  const [weightDeltaPct, setWeightDeltaPct] = useState<number>(0)
  const [volumeDeltaPct, setVolumeDeltaPct] = useState<number>(0)
  const [fuelPrice, setFuelPrice] = useState<number>(BASELINE_FUEL_PRICE)
  const [penaltyMultiplier, setPenaltyMultiplier] = useState<number>(BASELINE_PENALTY_MULT)

  const [liveBacked, setLiveBacked] = useState(false)
  const [simulatingRemote, setSimulatingRemote] = useState(false)
  const [remoteComparison, setRemoteComparison] = useState<BackendSimulationComparison | null>(null)
  const [snapshots, setSnapshots] = useState<SimulationSnapshotView[]>([])
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const [wRes, vRes, snapsRes] = await Promise.all([
          warehousesApi.list(),
          vehiclesApi.list(),
          simulationsApi.listSnapshots(),
        ])
        if (!mounted) return
        if (wRes.length > 0 && vRes.length > 0) {
          setWarehouseId(wRes[0].id)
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
          setVehicles(mappedVehicles)
          setSelectedVehicleId(mappedVehicles[0].id)
          setLiveBacked(true)
        }
        if (snapsRes.length > 0) {
          setSnapshots(snapsRes.map(mapSnapshotToView))
        }
      } catch {
        setLiveBacked(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [apiMode])

  const vehicle = useMemo(
    () => vehicles.find(v => v.id === selectedVehicleId) ?? vehicles[0],
    [vehicles, selectedVehicleId]
  )

  const simulatedMaxWeight = useMemo(
    () => Math.round(vehicle.maxWeight * (1 + weightDeltaPct / 100)),
    [vehicle.maxWeight, weightDeltaPct]
  )
  const simulatedMaxVolume = useMemo(
    () => Number((vehicle.maxVolume * (1 + volumeDeltaPct / 100)).toFixed(2)),
    [vehicle.maxVolume, volumeDeltaPct]
  )

  // Debounced live simulation against Spring Boot POST /api/simulations/run
  useEffect(() => {
    if (!liveBacked) {
      setRemoteComparison(null)
      return
    }

    const timer = setTimeout(async () => {
      setSimulatingRemote(true)
      try {
        const res = await simulationsApi.run({
          warehouseId,
          vehicleId: selectedVehicleId,
          weightDeltaPct,
          volumeDeltaPct,
          fuelPricePerLitre: fuelPrice,
          penaltyMultiplier,
        })
        setRemoteComparison(res)
      } catch {
        setRemoteComparison(null)
      } finally {
        setSimulatingRemote(false)
      }
    }, 250)

    return () => clearTimeout(timer)
  }, [
    liveBacked,
    warehouseId,
    selectedVehicleId,
    weightDeltaPct,
    volumeDeltaPct,
    fuelPrice,
    penaltyMultiplier,
  ])

  // Client-side DP fallback & instant preview
  const localBaseline = useMemo(
    () =>
      runOptimizationPipeline(CANDIDATE_ORDERS, {
        depot: WAREHOUSE_DEPOT,
        maxWeight: vehicle.maxWeight,
        maxVolume: vehicle.maxVolume,
        fuelPricePerLitre: BASELINE_FUEL_PRICE,
        fuelEfficiencyKmPerLitre: vehicle.fuelEfficiencyKmPerLitre,
        avgSpeedKmh: 38,
        stopServiceMins: 12,
        penaltyMultiplier: BASELINE_PENALTY_MULT,
      }),
    [vehicle]
  )

  const localSimulated = useMemo(
    () =>
      runOptimizationPipeline(CANDIDATE_ORDERS, {
        depot: WAREHOUSE_DEPOT,
        maxWeight: simulatedMaxWeight,
        maxVolume: simulatedMaxVolume,
        fuelPricePerLitre: fuelPrice,
        fuelEfficiencyKmPerLitre: vehicle.fuelEfficiencyKmPerLitre,
        avgSpeedKmh: 38,
        stopServiceMins: 12,
        penaltyMultiplier,
      }),
    [vehicle, simulatedMaxWeight, simulatedMaxVolume, fuelPrice, penaltyMultiplier]
  )

  const baselineKpis: BackendOptimizationKpis = remoteComparison?.baselineKpis ?? {
    profit: localBaseline.totalProfit,
    totalValue: localBaseline.totalValue,
    penaltySaved: localBaseline.penaltySaved,
    distanceKm: localBaseline.totalDistanceKm,
    fuelCost: localBaseline.estimatedFuelCost,
    weightUtilPct: localBaseline.weightUtilizationPct,
    volumeUtilPct: localBaseline.volumeUtilizationPct,
    estimatedDurationMins: localBaseline.estimatedDurationMins,
    packedCount: localBaseline.packedStops.length,
    rejectedCount: localBaseline.rejectedOrders.length,
  }

  const simulatedKpis: BackendOptimizationKpis = remoteComparison?.simulatedKpis ?? {
    profit: localSimulated.totalProfit,
    totalValue: localSimulated.totalValue,
    penaltySaved: localSimulated.penaltySaved,
    distanceKm: localSimulated.totalDistanceKm,
    fuelCost: localSimulated.estimatedFuelCost,
    weightUtilPct: localSimulated.weightUtilizationPct,
    volumeUtilPct: localSimulated.volumeUtilizationPct,
    estimatedDurationMins: localSimulated.estimatedDurationMins,
    packedCount: localSimulated.packedStops.length,
    rejectedCount: localSimulated.rejectedOrders.length,
  }

  const baselineAlgo = remoteComparison?.baselineAlgorithm ?? localBaseline.algorithmUsed
  const simulatedAlgo = remoteComparison?.simulatedAlgorithm ?? localSimulated.algorithmUsed

  const profitDelta = simulatedKpis.profit - baselineKpis.profit
  const ordersDelta = simulatedKpis.packedCount - baselineKpis.packedCount
  const baselineAvgUtil = (baselineKpis.weightUtilPct + baselineKpis.volumeUtilPct) / 2
  const simulatedAvgUtil = (simulatedKpis.weightUtilPct + simulatedKpis.volumeUtilPct) / 2
  const utilizationDelta = Number((simulatedAvgUtil - baselineAvgUtil).toFixed(1))
  const fuelDelta = simulatedKpis.fuelCost - baselineKpis.fuelCost

  const chartData = useMemo(
    () => [
      { metric: 'Net Profit', Baseline: baselineKpis.profit, Simulated: simulatedKpis.profit },
      { metric: 'Order Value', Baseline: baselineKpis.totalValue, Simulated: simulatedKpis.totalValue },
      { metric: 'Penalties Saved', Baseline: baselineKpis.penaltySaved, Simulated: simulatedKpis.penaltySaved },
      { metric: 'Fuel Cost', Baseline: baselineKpis.fuelCost, Simulated: simulatedKpis.fuelCost },
    ],
    [baselineKpis, simulatedKpis]
  )

  const handleReset = () => {
    setWeightDeltaPct(0)
    setVolumeDeltaPct(0)
    setFuelPrice(BASELINE_FUEL_PRICE)
    setPenaltyMultiplier(BASELINE_PENALTY_MULT)
  }

  const handleSaveSnapshot = async () => {
    const label = `${vehicle.truckNumber} (${weightDeltaPct >= 0 ? `+${weightDeltaPct}` : weightDeltaPct}% Wt)`
    try {
      const saved = await simulationsApi.saveSnapshot({
        name: label,
        warehouseId,
        vehicleId: vehicle.id,
        weightDeltaPct,
        volumeDeltaPct,
        fuelPricePerLitre: fuelPrice,
        penaltyMultiplier,
        baselineKpis,
        simulatedKpis,
      })
      setSnapshots(prev => [mapSnapshotToView(saved), ...prev])
      setToastMsg(`Saved snapshot "${saved.name}" to MongoDB.`)
    } catch (err) {
      if (isNetworkError(err)) {
        const demoSnap: SimulationSnapshotView = {
          id: `sim_${Date.now()}`,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          vehicleLabel: label,
          weightDeltaPct,
          volumeDeltaPct,
          fuelPrice,
          penaltyMultiplier,
          baselineProfit: baselineKpis.profit,
          simulatedProfit: simulatedKpis.profit,
          profitDelta,
          ordersDelta,
          utilizationDelta,
          packedCount: simulatedKpis.packedCount,
          algorithmUsed: simulatedAlgo,
        }
        setSnapshots(prev => [demoSnap, ...prev])
        setToastMsg(`Saved simulation snapshot (Demo Mode).`)
      } else {
        setToastMsg(extractApiErrorMessage(err, 'Could not save snapshot.'))
      }
    }
    setTimeout(() => setToastMsg(null), 3200)
  }

  const handleDeleteSnapshot = async (id: string) => {
    try {
      await simulationsApi.deleteSnapshot(id)
      setSnapshots(prev => prev.filter(s => s.id !== id))
    } catch (err) {
      if (isNetworkError(err)) {
        setSnapshots(prev => prev.filter(s => s.id !== id))
      } else {
        setToastMsg(extractApiErrorMessage(err, 'Could not delete snapshot.'))
        setTimeout(() => setToastMsg(null), 3200)
      }
    }
  }

  return (
    <div className="space-y-6 max-w-[1440px]">
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 right-6 z-[6000] flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-emerald-500/40 animate-fade-in"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="text-sm font-medium">{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">What-If Simulator</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Adjust truck capacity, fuel prices, and SLA penalty multipliers to stress-test the 2D Knapsack + TSP DP engine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="sim-reset-btn"
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Sliders
          </button>

          <button
            id="save-snapshot-btn"
            type="button"
            onClick={handleSaveSnapshot}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-sm font-semibold shadow-lg shadow-blue-500/25 transition-all active:scale-95"
          >
            <BookmarkPlus className="w-4 h-4" />
            Save Simulation Snapshot
          </button>
        </div>
      </div>

      {/* Controls + Side-by-Side Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Simulation Parameters</h2>
                <p className="text-xs text-slate-500">
                  {simulatingRemote ? 'Running backend DP simulation…' : 'DP engine re-solves in real time'}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {simulatingRemote ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Cpu className="w-3 h-3" />
              )}
              {simulatedAlgo}
            </span>
          </div>

          <div>
            <label
              htmlFor="sim-vehicle-select"
              className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wider mb-2"
            >
              <Truck className="w-3.5 h-3.5 text-blue-600" />
              Baseline Vehicle Fleet Model
            </label>
            <select
              id="sim-vehicle-select"
              value={selectedVehicleId}
              onChange={e => setSelectedVehicleId(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
            >
              {vehicles.map(v => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-weight" className="font-bold text-slate-800 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-blue-600" />
                Truck Weight Capacity
              </label>
              <span className="font-bold text-blue-700">
                {weightDeltaPct > 0 ? `+${weightDeltaPct}%` : `${weightDeltaPct}%`} ({simulatedMaxWeight} kg)
              </span>
            </div>
            <input
              id="slider-weight"
              type="range"
              min={-20}
              max={50}
              step={5}
              value={weightDeltaPct}
              onChange={e => setWeightDeltaPct(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>-20%</span>
              <span>Baseline ({vehicle.maxWeight} kg)</span>
              <span>+50%</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-volume" className="font-bold text-slate-800 flex items-center gap-1.5">
                <Box className="w-3.5 h-3.5 text-indigo-600" />
                Truck Volume Capacity
              </label>
              <span className="font-bold text-indigo-700">
                {volumeDeltaPct > 0 ? `+${volumeDeltaPct}%` : `${volumeDeltaPct}%`} ({simulatedMaxVolume} m³)
              </span>
            </div>
            <input
              id="slider-volume"
              type="range"
              min={-20}
              max={50}
              step={5}
              value={volumeDeltaPct}
              onChange={e => setVolumeDeltaPct(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>-20%</span>
              <span>Baseline ({vehicle.maxVolume} m³)</span>
              <span>+50%</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-fuel" className="font-bold text-slate-800 flex items-center gap-1.5">
                <Fuel className="w-3.5 h-3.5 text-amber-600" />
                Fuel Price per Litre
              </label>
              <span className="font-bold text-amber-700">₹{fuelPrice} / L</span>
            </div>
            <input
              id="slider-fuel"
              type="range"
              min={70}
              max={140}
              step={2}
              value={fuelPrice}
              onChange={e => setFuelPrice(Number(e.target.value))}
              className="w-full accent-amber-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>₹70 / L</span>
              <span>Baseline (₹{BASELINE_FUEL_PRICE})</span>
              <span>₹140 / L</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-penalty" className="font-bold text-slate-800 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                Late Penalty Multiplier
              </label>
              <span className="font-bold text-rose-700">{penaltyMultiplier.toFixed(1)}x</span>
            </div>
            <input
              id="slider-penalty"
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={penaltyMultiplier}
              onChange={e => setPenaltyMultiplier(Number(e.target.value))}
              className="w-full accent-rose-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>0.5x</span>
              <span>Baseline (1.0x)</span>
              <span>2.0x</span>
            </div>
          </div>
        </div>

        {/* Right: Side-by-Side Comparison + Recharts BarChart */}
        <div className="xl:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">Baseline Run vs. Simulated Run</h2>
                <p className="text-xs text-slate-600">
                  Live comparison showing net impact from parameter shifts
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <DeltaBadge delta={profitDelta} prefix="₹" unit=" Profit" />
                <DeltaBadge delta={utilizationDelta} unit="% Utilization" />
                <DeltaBadge delta={ordersDelta} unit=" Orders Packed" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Baseline Run
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 text-slate-700">
                    {baselineAlgo}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Net Profit</p>
                    <p className="text-lg font-bold text-slate-900">
                      ₹{Math.round(baselineKpis.profit).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Orders Packed</p>
                    <p className="text-lg font-bold text-slate-900">
                      {baselineKpis.packedCount} / {baselineKpis.packedCount + baselineKpis.rejectedCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Avg. Utilization</p>
                    <p className="text-sm font-bold text-slate-800">{baselineAvgUtil.toFixed(1)}%</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Distance / Fuel</p>
                    <p className="text-sm font-bold text-slate-800">
                      {baselineKpis.distanceKm} km · ₹{Math.round(baselineKpis.fuelCost).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                    Simulated Run
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-600 text-white">
                    {simulatedAlgo}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-blue-700">Net Profit</p>
                    <p className="text-lg font-bold text-slate-900">
                      ₹{Math.round(simulatedKpis.profit).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-blue-700">Orders Packed</p>
                    <p className="text-lg font-bold text-slate-900">
                      {simulatedKpis.packedCount} / {simulatedKpis.packedCount + simulatedKpis.rejectedCount}
                    </p>
                  </div>
                  <div>
                    <p className="text-blue-700">Avg. Utilization</p>
                    <p className="text-sm font-bold text-slate-900">{simulatedAvgUtil.toFixed(1)}%</p>
                  </div>
                  <div>
                    <p className="text-blue-700">Distance / Fuel</p>
                    <p className="text-sm font-bold text-slate-900">
                      {simulatedKpis.distanceKm} km · ₹{Math.round(simulatedKpis.fuelCost).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Weight Util: <strong className="text-slate-900">{simulatedKpis.weightUtilPct}%</strong> · Volume Util:{' '}
                <strong className="text-slate-900">{simulatedKpis.volumeUtilPct}%</strong>
              </span>
              <div className="flex items-center gap-2">
                <span>Fuel Cost Delta:</span>
                <DeltaBadge delta={fuelDelta} prefix="₹" invertGood />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-bold text-slate-900">Financial & Penalty Impact Comparison</h3>
              <p className="text-xs text-slate-600">Baseline vs. Simulated breakdown (in INR ₹)</p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="metric"
                    tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                  />
                  <YAxis
                    tick={{ fill: '#475569', fontSize: 11 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickFormatter={val => `₹${Math.round(val / 1000)}k`}
                  />
                  <Tooltip content={<ComparisonTooltip />} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Baseline" fill="#94a3b8" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  <Bar dataKey="Simulated" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={40} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Saved Simulation Snapshots List */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Saved Simulation Snapshots ({snapshots.length})
            </h3>
            <p className="text-xs text-slate-600">
              Persisted parameter scenarios in MongoDB (or Demo state when offline)
            </p>
          </div>
        </div>

        {snapshots.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50/70">
            <p className="text-sm font-semibold text-slate-700">No snapshots saved yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust any slider above and click &ldquo;Save Simulation Snapshot&rdquo; to record a scenario.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {snapshots.map(snap => (
              <div key={snap.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-bold text-blue-700">
                      {snap.vehicleLabel} · {snap.createdAt}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      Weight {snap.weightDeltaPct >= 0 ? `+${snap.weightDeltaPct}` : snap.weightDeltaPct}% · Vol{' '}
                      {snap.volumeDeltaPct >= 0 ? `+${snap.volumeDeltaPct}` : snap.volumeDeltaPct}% · ₹
                      {snap.fuelPrice}/L · {snap.penaltyMultiplier.toFixed(1)}x SLA
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete snapshot"
                    onClick={() => handleDeleteSnapshot(snap.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <DeltaBadge delta={snap.profitDelta} prefix="₹" unit=" Profit" />
                  <DeltaBadge delta={snap.utilizationDelta} unit="% Util" />
                  <DeltaBadge delta={snap.ordersDelta} unit=" Orders" />
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200 text-slate-700">
                  <span>
                    Simulated Net: <strong>₹{Math.round(snap.simulatedProfit).toLocaleString()}</strong>
                  </span>
                  <span className="font-semibold text-indigo-700">
                    {snap.packedCount} drops ({snap.algorithmUsed})
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default SimulationPage
