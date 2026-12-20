import React, { useState, useCallback } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Zap, Truck, MapPin, Fuel, Clock, Play, RotateCcw,
  Upload, CheckCircle, XCircle, AlertTriangle, ChevronDown,
  Package, TrendingUp, Scale, Box, Route
} from 'lucide-react'
import { optimizationApi, warehouseApi } from '../../api'
import { OptimizationResult, OptimizeRequest, SimulateRequest, Warehouse } from '../../types'
import SFOMap from '../../components/map/SFOMap'
import clsx from 'clsx'

// ─── Metric Card ──────────────────────────────────────────────────────────────

interface MetricCardProps {
  label: string
  value: string
  sub?: string
  color?: string
  icon: React.ElementType
}

const MetricCard: React.FC<MetricCardProps> = ({ label, value, sub, color = 'text-slate-200', icon: Icon }) => (
  <div className="glass-card p-4 border border-dark-700/40">
    <div className="flex items-center gap-2 mb-2">
      <Icon className="w-3.5 h-3.5 text-dark-400" />
      <span className="text-xs text-dark-400 font-medium">{label}</span>
    </div>
    <p className={clsx('text-xl font-bold leading-none', color)}>{value}</p>
    {sub && <p className="text-[10px] text-dark-500 mt-1">{sub}</p>}
  </div>
)

// ─── Route Stop Row ───────────────────────────────────────────────────────────

interface RouteStopRowProps {
  stop: OptimizationResult['routeStops'][0]
  index: number
}

const RouteStopRow: React.FC<RouteStopRowProps> = ({ stop, index }) => (
  <div className="flex items-start gap-3 p-3 rounded-xl hover:bg-dark-700/30 transition-colors group">
    <div className="flex flex-col items-center flex-shrink-0">
      <div className="w-6 h-6 rounded-full bg-primary-600/30 border border-primary-500/50 flex items-center justify-center text-xs font-bold text-primary-400">
        {index}
      </div>
      {index < 99 && <div className="w-px h-6 bg-dark-600 mt-1" />}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-200 leading-none">{stop.customerName}</p>
          <p className="text-xs text-dark-400 mt-0.5 truncate">{stop.address}</p>
        </div>
        <div className={clsx(
          'badge flex-shrink-0',
          stop.status === 'DELIVERED' ? 'badge-success' :
          stop.status === 'FAILED' ? 'badge-danger' :
          stop.status === 'ARRIVED' ? 'badge-info' : 'badge-gray'
        )}>
          {stop.status}
        </div>
      </div>
      <div className="flex gap-3 mt-1.5 text-[10px] text-dark-500">
        <span>{stop.weightKg?.toFixed(1)}kg</span>
        <span>{stop.volumeCbm?.toFixed(3)}m³</span>
        <span className="text-emerald-400">₹{stop.orderValue?.toLocaleString()}</span>
        {stop.etaMinutes && <span className="text-amber-400">ETA {stop.etaMinutes}min</span>}
        {stop.distanceFromPreviousKm && <span>{stop.distanceFromPreviousKm.toFixed(1)}km</span>}
      </div>
    </div>
  </div>
)

// ─── Optimization Panel ───────────────────────────────────────────────────────

const OptimizationPanel: React.FC = () => {
  const [result, setResult] = useState<OptimizationResult | null>(null)
  const [showParams, setShowParams] = useState(true)
  const [isAnimating, setIsAnimating] = useState(false)
  const [animationIndex, setAnimationIndex] = useState(0)
  const [activeTab, setActiveTab] = useState<'route' | 'stops' | 'rejected'>('route')

  const [params, setParams] = useState({
    warehouseId: '',
    vehicleId: 'VH001',
    vehicleMaxWeightKg: 5000,
    vehicleMaxVolumeCbm: 30,
    fuelPricePerLiter: 92,
    fuelEfficiencyKmPerLiter: 12,
    shiftDurationMinutes: 480,
    deliveryDate: new Date().toISOString().split('T')[0],
  })

  const { data: warehouses = [] } = useQuery<Warehouse[]>({
    queryKey: ['warehouses-active'],
    queryFn: warehouseApi.getActive,
  })

  const optimizeMutation = useMutation({
    mutationFn: (req: OptimizeRequest) => optimizationApi.optimize(req),
    onSuccess: (data) => {
      setResult(data)
      setShowParams(false)
    },
  })

  const simulateMutation = useMutation({
    mutationFn: (req: SimulateRequest) => optimizationApi.simulate(req),
    onSuccess: setResult,
  })

  const handleOptimize = () => {
    optimizeMutation.mutate({
      ...params,
      driverId: undefined,
      forcedOrderIds: undefined,
    } as OptimizeRequest)
  }

  const handleSimulate = () => {
    simulateMutation.mutate({
      ...params,
      penaltyMultiplier: 1.5,
    } as SimulateRequest)
  }

  const handleAnimate = () => {
    if (!result) return
    setIsAnimating(true)
    setAnimationIndex(0)

    const coords = result.routeCoordinates
    let i = 0
    const interval = setInterval(() => {
      i++
      setAnimationIndex(i)
      if (i >= coords.length - 1) {
        clearInterval(interval)
        setIsAnimating(false)
      }
    }, 100)
  }

  const isLoading = optimizeMutation.isPending || simulateMutation.isPending
  const error = optimizeMutation.error || simulateMutation.error

  const utilColor = (pct: number) =>
    pct >= 90 ? 'text-red-400' : pct >= 70 ? 'text-emerald-400' : 'text-amber-400'

  return (
    <div className="flex h-full">
      {/* ── Left Panel: Map ── */}
      <div className="flex-1 p-4 min-w-0">
        <SFOMap
          result={result}
          isAnimating={isAnimating}
          animationIndex={animationIndex}
          className="h-full min-h-[500px]"
        />
      </div>

      {/* ── Right Panel: Controls + Results ── */}
      <div className="w-[420px] flex flex-col border-l border-dark-700/50 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-dark-700/50">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Zap className="w-4 h-4 text-primary-400" />
                Route Optimizer
              </h2>
              <p className="text-xs text-dark-400 mt-0.5">DP Knapsack + TSP Algorithm</p>
            </div>
            {result && (
              <button
                onClick={() => { setResult(null); setShowParams(true) }}
                className="btn-secondary py-1.5 text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* ── Params ── */}
          <AnimatePresence>
            {showParams && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, height: 0, overflow: 'hidden' }}
                className="p-4 space-y-4"
              >
                {/* Warehouse */}
                <div>
                  <label className="text-xs font-medium text-dark-400 mb-1.5 block">Warehouse</label>
                  <select
                    value={params.warehouseId}
                    onChange={e => setParams(p => ({ ...p, warehouseId: e.target.value }))}
                    className="input-field"
                  >
                    <option value="">Select warehouse...</option>
                    {warehouses.map(w => (
                      <option key={w.id} value={w.id}>{w.name} — {w.city}</option>
                    ))}
                    <option value="demo-wh">Demo Warehouse (Mumbai)</option>
                  </select>
                </div>

                {/* Vehicle capacity */}
                <div>
                  <label className="text-xs font-medium text-dark-400 mb-1.5 block flex items-center gap-1">
                    <Truck className="w-3 h-3" /> Vehicle Capacity
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-dark-500 mb-1 block">Max Weight (kg)</label>
                      <input type="number" className="input-field" value={params.vehicleMaxWeightKg}
                        onChange={e => setParams(p => ({ ...p, vehicleMaxWeightKg: +e.target.value }))} />
                    </div>
                    <div>
                      <label className="text-[10px] text-dark-500 mb-1 block">Max Volume (m³)</label>
                      <input type="number" step="0.1" className="input-field" value={params.vehicleMaxVolumeCbm}
                        onChange={e => setParams(p => ({ ...p, vehicleMaxVolumeCbm: +e.target.value }))} />
                    </div>
                  </div>
                </div>

                {/* Fuel */}
                <div>
                  <label className="text-xs font-medium text-dark-400 mb-1.5 block flex items-center gap-1">
                    <Fuel className="w-3 h-3" /> Fuel Settings
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-dark-500 mb-1 block">Fuel Price (₹/L)</label>
                      <input type="number" className="input-field" value={params.fuelPricePerLiter}
                        onChange={e => setParams(p => ({ ...p, fuelPricePerLiter: +e.target.value }))} />
                    </div>
                    <div>
                      <label className="text-[10px] text-dark-500 mb-1 block">Efficiency (km/L)</label>
                      <input type="number" className="input-field" value={params.fuelEfficiencyKmPerLiter}
                        onChange={e => setParams(p => ({ ...p, fuelEfficiencyKmPerLiter: +e.target.value }))} />
                    </div>
                  </div>
                </div>

                {/* Shift + Date */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-dark-500 mb-1 block flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Shift (min)
                    </label>
                    <input type="number" className="input-field" value={params.shiftDurationMinutes}
                      onChange={e => setParams(p => ({ ...p, shiftDurationMinutes: +e.target.value }))} />
                  </div>
                  <div>
                    <label className="text-[10px] text-dark-500 mb-1 block">Delivery Date</label>
                    <input type="date" className="input-field" value={params.deliveryDate}
                      onChange={e => setParams(p => ({ ...p, deliveryDate: e.target.value }))} />
                  </div>
                </div>

                {/* Algorithm info */}
                <div className="glass-card p-3 border border-primary-500/20 bg-primary-500/5">
                  <p className="text-xs font-semibold text-primary-400 mb-1.5">Algorithm Auto-Selection</p>
                  <div className="space-y-1 text-[10px] text-dark-400">
                    <p>📦 <span className="text-slate-300">2D Knapsack DP</span> → Best order selection</p>
                    <p>🗺️ <span className="text-slate-300">Held-Karp TSP</span> → Optimal route (≤15 stops)</p>
                    <p>⚡ <span className="text-slate-300">NN + 2-Opt</span> → Heuristic ({'>'}15 stops)</p>
                    <p>🛣️ <span className="text-slate-300">OSRM</span> → Road polyline display only</p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Error ── */}
          {error && (
            <div className="mx-4 mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-red-400">Optimization Error</p>
                <p className="text-[10px] text-red-300/70 mt-0.5">
                  {error instanceof Error ? error.message : 'Unknown error. Is the backend running?'}
                </p>
              </div>
            </div>
          )}

          {/* ── Results ── */}
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-4 space-y-4"
            >
              {/* Algorithm badge */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge badge-info">{result.algorithmUsed?.replace('_', ' ')}</span>
                <span className="badge badge-purple">{result.selectionAlgorithm?.replace('_', ' ')}</span>
                <span className={clsx('badge', result.status === 'COMPLETED' ? 'badge-success' : 'badge-warning')}>
                  {result.status}
                </span>
              </div>

              {/* Metrics grid */}
              <div className="grid grid-cols-2 gap-2">
                <MetricCard label="Distance" value={`${result.totalDistanceKm?.toFixed(1)}km`}
                  icon={Route} color="text-blue-400" sub={`${result.totalDurationMinutes}min`} />
                <MetricCard label="Orders" value={`${result.selectedOrders}/${result.totalOrders}`}
                  icon={Package} color="text-emerald-400"
                  sub={`${result.rejectedOrders} rejected`} />
                <MetricCard label="Weight Util" value={`${result.weightUtilizationPercent?.toFixed(1)}%`}
                  icon={Scale} color={utilColor(result.weightUtilizationPercent)}
                  sub={`${result.totalWeightKg?.toFixed(0)}kg`} />
                <MetricCard label="Volume Util" value={`${result.volumeUtilizationPercent?.toFixed(1)}%`}
                  icon={Box} color={utilColor(result.volumeUtilizationPercent)}
                  sub={`${result.totalVolumeCbm?.toFixed(2)}m³`} />
                <MetricCard label="Fuel Cost" value={`₹${result.estimatedFuelCost?.toFixed(0)}`}
                  icon={Fuel} color="text-red-400"
                  sub={`${result.estimatedFuelLiters?.toFixed(1)}L`} />
                <MetricCard label="Net Profit" value={`₹${result.estimatedProfit?.toFixed(0)}`}
                  icon={TrendingUp} color="text-emerald-400"
                  sub={`₹${result.penaltySaved?.toFixed(0)} saved`} />
              </div>

              {/* Tabs */}
              <div className="flex gap-1 p-1 bg-dark-800 rounded-xl">
                {(['route', 'stops', 'rejected'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={clsx(
                      'flex-1 py-1.5 text-xs font-medium rounded-lg capitalize transition-all',
                      activeTab === tab
                        ? 'bg-primary-600/30 text-primary-300 border border-primary-500/30'
                        : 'text-dark-400 hover:text-slate-300'
                    )}
                  >
                    {tab}
                    {tab === 'stops' && <span className="ml-1 text-[10px]">({result.selectedOrders})</span>}
                    {tab === 'rejected' && <span className="ml-1 text-[10px]">({result.rejectedOrders})</span>}
                  </button>
                ))}
              </div>

              {/* Route stops */}
              {activeTab === 'stops' && (
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 px-3 py-2 text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
                    <MapPin className="w-3 h-3" /> START: {result.warehouseName}
                  </div>
                  {result.routeStops.map((stop, idx) => (
                    <RouteStopRow key={stop.orderId} stop={stop} index={idx + 1} />
                  ))}
                  <div className="flex items-center gap-2 px-3 py-2 text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
                    <MapPin className="w-3 h-3" /> RETURN: {result.warehouseName}
                  </div>
                </div>
              )}

              {activeTab === 'rejected' && (
                <div className="space-y-1">
                  {result.rejectedOrderIds.length === 0 ? (
                    <div className="text-center py-6 text-sm text-dark-500">
                      <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-50" />
                      All orders fit in the vehicle!
                    </div>
                  ) : (
                    result.rejectedOrderIds.map((id, i) => (
                      <div key={id} className="flex items-center gap-2 p-2.5 rounded-lg bg-dark-700/30 border border-dark-700">
                        <XCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                        <span className="text-xs text-slate-400 font-mono">{id.slice(-12)}</span>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'route' && result.routeCoordinates?.length > 0 && (
                <div className="space-y-2">
                  <div className="glass-card p-3 border border-dark-700/40">
                    <p className="text-xs text-dark-400 mb-2">Route Sequence</p>
                    <div className="flex flex-wrap gap-1">
                      <span className="badge badge-purple text-[10px]">🏭 Warehouse</span>
                      {result.routeStops.map((s, i) => (
                        <span key={i} className="badge badge-info text-[10px]">
                          {i + 1}. {s.customerName.split(' ')[0]}
                        </span>
                      ))}
                      <span className="badge badge-purple text-[10px]">🏭 Return</span>
                    </div>
                  </div>
                  <p className="text-[10px] text-dark-500 text-center">
                    {result.routeCoordinates.length} road points from OSRM
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </div>

        {/* ── Action Buttons ── */}
        <div className="p-4 border-t border-dark-700/50 space-y-2">
          {result && (
            <button onClick={handleAnimate} disabled={isAnimating}
              className="btn-secondary w-full justify-center">
              <Play className="w-4 h-4" />
              {isAnimating ? 'Animating Route...' : 'Animate Delivery Route'}
            </button>
          )}
          <div className="flex gap-2">
            <button
              onClick={handleOptimize}
              disabled={isLoading}
              className="btn-primary flex-1 justify-center"
            >
              {isLoading && optimizeMutation.isPending
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Running...</>
                : <><Zap className="w-4 h-4" /> Optimize</>
              }
            </button>
            <button
              onClick={handleSimulate}
              disabled={isLoading}
              className="btn-secondary flex-1 justify-center"
            >
              {isLoading && simulateMutation.isPending
                ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> ...</>
                : <><RotateCcw className="w-4 h-4" /> Simulate</>
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OptimizationPanel
