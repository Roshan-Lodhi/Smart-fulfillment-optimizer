import React, { useMemo, useState } from 'react'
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
} from 'lucide-react'
import { runOptimizationPipeline } from '../../../utils/dpOptimizer'
import {
  CANDIDATE_ORDERS,
  PLANNER_VEHICLES,
  WAREHOUSE_DEPOT,
} from '../managerOptimizationData'

interface SimulationSnapshot {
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

const SimulationPage: React.FC = () => {
  const [selectedVehicleId, setSelectedVehicleId] = useState(PLANNER_VEHICLES[0].id)
  const [weightDeltaPct, setWeightDeltaPct] = useState<number>(0)
  const [volumeDeltaPct, setVolumeDeltaPct] = useState<number>(0)
  const [fuelPrice, setFuelPrice] = useState<number>(BASELINE_FUEL_PRICE)
  const [penaltyMultiplier, setPenaltyMultiplier] = useState<number>(BASELINE_PENALTY_MULT)
  const [snapshots, setSnapshots] = useState<SimulationSnapshot[]>([])
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const vehicle = useMemo(
    () => PLANNER_VEHICLES.find(v => v.id === selectedVehicleId) ?? PLANNER_VEHICLES[0],
    [selectedVehicleId]
  )

  const simulatedMaxWeight = useMemo(
    () => Math.round(vehicle.maxWeight * (1 + weightDeltaPct / 100)),
    [vehicle.maxWeight, weightDeltaPct]
  )
  const simulatedMaxVolume = useMemo(
    () => Number((vehicle.maxVolume * (1 + volumeDeltaPct / 100)).toFixed(2)),
    [vehicle.maxVolume, volumeDeltaPct]
  )

  // Live Baseline Run
  const baseline = useMemo(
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

  // Live Simulated Run (recomputes instantaneously on slider moves)
  const simulated = useMemo(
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

  const profitDelta = simulated.totalProfit - baseline.totalProfit
  const ordersDelta = simulated.packedStops.length - baseline.packedStops.length
  const baselineAvgUtil =
    (baseline.weightUtilizationPct + baseline.volumeUtilizationPct) / 2
  const simulatedAvgUtil =
    (simulated.weightUtilizationPct + simulated.volumeUtilizationPct) / 2
  const utilizationDelta = Number((simulatedAvgUtil - baselineAvgUtil).toFixed(1))
  const fuelDelta = simulated.estimatedFuelCost - baseline.estimatedFuelCost

  const chartData = useMemo(
    () => [
      {
        metric: 'Net Profit',
        Baseline: baseline.totalProfit,
        Simulated: simulated.totalProfit,
      },
      {
        metric: 'Order Value',
        Baseline: baseline.totalValue,
        Simulated: simulated.totalValue,
      },
      {
        metric: 'Penalties Saved',
        Baseline: baseline.penaltySaved,
        Simulated: simulated.penaltySaved,
      },
      {
        metric: 'Fuel Cost',
        Baseline: baseline.estimatedFuelCost,
        Simulated: simulated.estimatedFuelCost,
      },
    ],
    [baseline, simulated]
  )

  const handleReset = () => {
    setWeightDeltaPct(0)
    setVolumeDeltaPct(0)
    setFuelPrice(BASELINE_FUEL_PRICE)
    setPenaltyMultiplier(BASELINE_PENALTY_MULT)
  }

  const handleSaveSnapshot = () => {
    const snap: SimulationSnapshot = {
      id: `sim_${Date.now()}`,
      createdAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      vehicleLabel: vehicle.truckNumber,
      weightDeltaPct,
      volumeDeltaPct,
      fuelPrice,
      penaltyMultiplier,
      baselineProfit: baseline.totalProfit,
      simulatedProfit: simulated.totalProfit,
      profitDelta,
      ordersDelta,
      utilizationDelta,
      packedCount: simulated.packedStops.length,
      algorithmUsed: simulated.algorithmUsed,
    }
    setSnapshots(prev => [snap, ...prev])
    setToastMsg(`Saved simulation snapshot (${snap.vehicleLabel} · ${snap.createdAt})`)
    setTimeout(() => setToastMsg(null), 3000)
  }

  const handleDeleteSnapshot = (id: string) => {
    setSnapshots(prev => prev.filter(s => s.id !== id))
  }

  return (
    <div className="space-y-6 max-w-[1440px]">
      {/* Toast banner */}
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
            Adjust truck capacity, fuel prices, and SLA penalty multipliers to stress-test the live 2D Knapsack + TSP DP engine against {CANDIDATE_ORDERS.length} pending orders.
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
        {/* Left: Interactive Sliders */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Simulation Parameters</h2>
                <p className="text-xs text-slate-500">DP engine re-solves in real time</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Cpu className="w-3 h-3" />
              {simulated.algorithmUsed}
            </span>
          </div>

          {/* Vehicle Select */}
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
              {PLANNER_VEHICLES.map(v => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          {/* Slider 1: Weight Capacity */}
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

          {/* Slider 2: Volume Capacity */}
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

          {/* Slider 3: Fuel Price per Litre */}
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

          {/* Slider 4: Late Penalty Multiplier */}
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
          {/* Side-by-Side Comparison Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Baseline Run vs. Simulated Run
                </h2>
                <p className="text-xs text-slate-600">
                  Live comparison showing exact net impact from parameter shifts
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <DeltaBadge delta={profitDelta} prefix="₹" unit=" Profit" />
                <DeltaBadge delta={utilizationDelta} unit="% Utilization" />
                <DeltaBadge delta={ordersDelta} unit=" Orders Packed" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Baseline Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Baseline Run
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 text-slate-700">
                    {baseline.algorithmUsed}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-slate-500">Net Profit</p>
                    <p className="text-lg font-bold text-slate-900">
                      ₹{baseline.totalProfit.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Orders Packed</p>
                    <p className="text-lg font-bold text-slate-900">
                      {baseline.packedStops.length} / {CANDIDATE_ORDERS.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Avg. Utilization</p>
                    <p className="text-sm font-bold text-slate-800">
                      {baselineAvgUtil.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Distance / Fuel</p>
                    <p className="text-sm font-bold text-slate-800">
                      {baseline.totalDistanceKm} km · ₹{baseline.estimatedFuelCost.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              {/* Simulated Card */}
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-800">
                    Simulated Run
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-600 text-white">
                    {simulated.algorithmUsed}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-blue-700">Net Profit</p>
                    <p className="text-lg font-bold text-slate-900">
                      ₹{simulated.totalProfit.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-blue-700">Orders Packed</p>
                    <p className="text-lg font-bold text-slate-900">
                      {simulated.packedStops.length} / {CANDIDATE_ORDERS.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-blue-700">Avg. Utilization</p>
                    <p className="text-sm font-bold text-slate-900">
                      {simulatedAvgUtil.toFixed(1)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-blue-700">Distance / Fuel</p>
                    <p className="text-sm font-bold text-slate-900">
                      {simulated.totalDistanceKm} km · ₹{simulated.estimatedFuelCost.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Extra Fuel Delta row */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Weight Util: <strong className="text-slate-900">{simulated.weightUtilizationPct}%</strong> · Volume Util:{' '}
                <strong className="text-slate-900">{simulated.volumeUtilizationPct}%</strong>
              </span>
              <div className="flex items-center gap-2">
                <span>Fuel Cost Delta:</span>
                <DeltaBadge delta={fuelDelta} prefix="₹" invertGood />
              </div>
            </div>
          </div>

          {/* Recharts Comparison Bar Chart */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
            <div className="mb-4">
              <h3 className="text-base font-bold text-slate-900">
                Financial & Penalty Impact Comparison
              </h3>
              <p className="text-xs text-slate-600">
                Baseline vs. Simulated breakdown (in INR ₹)
              </p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 12, left: 4, bottom: 0 }}
                >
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
                  <Bar
                    dataKey="Baseline"
                    fill="#94a3b8"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  />
                  <Bar
                    dataKey="Simulated"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  />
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
              Save parameter presets to compare scenarios side-by-side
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
              <div
                key={snap.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3"
              >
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
                    Simulated Net: <strong>₹{snap.simulatedProfit.toLocaleString()}</strong>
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
