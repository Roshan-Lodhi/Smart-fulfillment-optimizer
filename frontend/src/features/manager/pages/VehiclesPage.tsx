import React, { useState } from 'react'
import {
  Truck, User, Weight, Box, Zap, CheckCircle2, Clock, AlertTriangle,
  ChevronRight, Search, Filter,
} from 'lucide-react'

// ─── Types & Mock Data ────────────────────────────────────────────────────────

type VehicleStatus = 'Idle' | 'On Route' | 'Maintenance'

interface Vehicle {
  id: string
  truckNumber: string
  model: string
  maxWeight: number
  maxVolume: number
  currentWeight: number
  currentVolume: number
  driver: string
  driverPhone: string
  status: VehicleStatus
  location: string
  lastService: string
}

const MOCK_VEHICLES: Vehicle[] = [
  {
    id: 'v001', truckNumber: 'MH-04-AB-1234', model: 'Tata Ace Gold',
    maxWeight: 750, maxVolume: 6.5, currentWeight: 480, currentVolume: 3.8,
    driver: 'Ramesh Yadav', driverPhone: '+91 98001 11234',
    status: 'On Route', location: 'Andheri East, Mumbai', lastService: '2024-05-10',
  },
  {
    id: 'v002', truckNumber: 'MH-04-CD-5678', model: 'Mahindra Bolero Pik-Up',
    maxWeight: 1200, maxVolume: 9.2, currentWeight: 0, currentVolume: 0,
    driver: 'Suresh Kumar', driverPhone: '+91 98002 22345',
    status: 'Idle', location: 'Depot — BKC Yard', lastService: '2024-06-01',
  },
  {
    id: 'v003', truckNumber: 'MH-04-EF-9012', model: 'Eicher Pro 1110',
    maxWeight: 5000, maxVolume: 28.0, currentWeight: 4100, currentVolume: 21.5,
    driver: 'Manoj Singh', driverPhone: '+91 98003 33456',
    status: 'On Route', location: 'Thane Bypass', lastService: '2024-04-18',
  },
  {
    id: 'v004', truckNumber: 'MH-04-GH-3456', model: 'Tata 407',
    maxWeight: 2500, maxVolume: 16.8, currentWeight: 0, currentVolume: 0,
    driver: 'Unassigned', driverPhone: '—',
    status: 'Maintenance', location: 'Service Center, Kurla', lastService: '2024-06-19',
  },
  {
    id: 'v005', truckNumber: 'MH-04-IJ-7890', model: 'Ashok Leyland Dost',
    maxWeight: 1500, maxVolume: 11.0, currentWeight: 750, currentVolume: 5.1,
    driver: 'Prakash Verma', driverPhone: '+91 98005 55678',
    status: 'Idle', location: 'Depot — BKC Yard', lastService: '2024-05-28',
  },
  {
    id: 'v006', truckNumber: 'MH-04-KL-2345', model: 'Force Traveller',
    maxWeight: 900, maxVolume: 7.8, currentWeight: 870, currentVolume: 7.0,
    driver: 'Dinesh Patil', driverPhone: '+91 98006 66789',
    status: 'On Route', location: 'Goregaon West', lastService: '2024-05-15',
  },
]

// ─── Status Config ────────────────────────────────────────────────────────────

const statusConfig: Record<VehicleStatus, { class: string; dot: string; icon: React.ElementType }> = {
  'On Route':    { class: 'bg-blue-50 text-blue-700 border-blue-200',       dot: 'bg-blue-500',    icon: Zap },
  Idle:          { class: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500', icon: CheckCircle2 },
  Maintenance:   { class: 'bg-amber-50 text-amber-700 border-amber-200',    dot: 'bg-amber-500',   icon: AlertTriangle },
}

// ─── Capacity Bar ─────────────────────────────────────────────────────────────

const CapacityBar: React.FC<{ used: number; max: number; label: string; unit: string; color: string }> = ({
  used, max, label, unit, color,
}) => {
  const pct = max > 0 ? Math.min((used / max) * 100, 100) : 0
  const barColor = pct > 85 ? 'bg-red-500' : pct > 60 ? 'bg-amber-500' : color

  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-slate-500 font-medium">{label}</span>
        <span className="text-slate-600 font-semibold">
          {used}/{max} <span className="text-slate-400">{unit}</span>
        </span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ─── Vehicle Card ─────────────────────────────────────────────────────────────

const VehicleCard: React.FC<{ vehicle: Vehicle }> = ({ vehicle }) => {
  const sc = statusConfig[vehicle.status]
  const StatusIcon = sc.icon

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 group">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{vehicle.model}</p>
          <h3 className="text-base font-bold text-slate-800 font-mono">{vehicle.truckNumber}</h3>
        </div>
        <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${sc.class}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} ${vehicle.status === 'On Route' ? 'animate-pulse' : ''}`} />
          {vehicle.status}
        </span>
      </div>

      {/* Capacity bars */}
      <div className="space-y-3 mb-4">
        <CapacityBar
          label="Weight"
          used={vehicle.currentWeight}
          max={vehicle.maxWeight}
          unit="kg"
          color="bg-blue-500"
        />
        <CapacityBar
          label="Volume"
          used={vehicle.currentVolume}
          max={vehicle.maxVolume}
          unit="cbm"
          color="bg-violet-500"
        />
      </div>

      {/* Driver */}
      <div className="flex items-center gap-2.5 py-3 border-t border-slate-100">
        <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
          <User className="w-3.5 h-3.5 text-slate-500" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-700 truncate">{vehicle.driver}</p>
          <p className="text-[11px] text-slate-400">{vehicle.driverPhone}</p>
        </div>
      </div>

      {/* Location */}
      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-1">
        <div className="w-1.5 h-1.5 bg-slate-300 rounded-full" />
        <span className="truncate">{vehicle.location}</span>
      </div>

      {/* Action */}
      <button className="mt-4 w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold text-blue-600 border border-blue-200 hover:bg-blue-50 transition-colors">
        View Details
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

// ─── Vehicles Page ────────────────────────────────────────────────────────────

const VehiclesPage: React.FC = () => {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')

  const filtered = MOCK_VEHICLES.filter(v => {
    const matchSearch =
      v.truckNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.driver.toLowerCase().includes(search.toLowerCase()) ||
      v.model.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'All' || v.status === statusFilter
    return matchSearch && matchStatus
  })

  const counts = {
    all: MOCK_VEHICLES.length,
    onRoute: MOCK_VEHICLES.filter(v => v.status === 'On Route').length,
    idle: MOCK_VEHICLES.filter(v => v.status === 'Idle').length,
    maintenance: MOCK_VEHICLES.filter(v => v.status === 'Maintenance').length,
  }

  return (
    <div className="space-y-5 max-w-[1400px]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Fleet Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">{MOCK_VEHICLES.length} vehicles · Mumbai Central Depot</p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-all shadow-lg shadow-blue-500/25">
          <Truck className="w-4 h-4" />
          Add Vehicle
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Fleet',  count: counts.all,         color: 'bg-slate-50 text-slate-700 border-slate-200', filter: 'All' },
          { label: 'On Route',     count: counts.onRoute,     color: 'bg-blue-50 text-blue-700 border-blue-200', filter: 'On Route' },
          { label: 'Idle',         count: counts.idle,        color: 'bg-emerald-50 text-emerald-700 border-emerald-200', filter: 'Idle' },
          { label: 'Maintenance',  count: counts.maintenance, color: 'bg-amber-50 text-amber-700 border-amber-200', filter: 'Maintenance' },
        ].map(chip => (
          <button
            key={chip.label}
            onClick={() => setStatusFilter(chip.filter)}
            className={`flex items-center justify-between p-3 rounded-xl border text-sm font-semibold transition-all ${chip.color} ${statusFilter === chip.filter ? 'ring-2 ring-blue-500/40 ring-offset-1' : 'hover:opacity-80'}`}
          >
            <span>{chip.label}</span>
            <span className="text-xl font-bold">{chip.count}</span>
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search trucks, drivers…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white w-64 transition-all"
          />
        </div>

        <span className="text-sm text-slate-400 sm:ml-auto">
          Showing {filtered.length} of {MOCK_VEHICLES.length} vehicles
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map(v => <VehicleCard key={v.id} vehicle={v} />)}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-20 text-slate-400 bg-white rounded-2xl border border-slate-200">
          <Truck className="w-10 h-10 mx-auto mb-3 opacity-20" />
          <p className="font-medium text-slate-500">No vehicles match your filter</p>
        </div>
      )}
    </div>
  )
}

export default VehiclesPage
