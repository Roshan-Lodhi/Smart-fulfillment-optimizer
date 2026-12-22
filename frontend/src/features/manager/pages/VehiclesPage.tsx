import React, { useCallback, useEffect, useState } from 'react'
import {
  Truck,
  User,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Search,
  Edit2,
  Trash2,
  X,
  Loader2,
  Plus,
} from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import {
  BackendVehicle,
  BackendVehicleStatus,
  BackendWarehouse,
  extractApiErrorMessage,
  isNetworkError,
  vehiclesApi,
  warehousesApi,
} from '../../../services/api'

const FALLBACK_VEHICLES: BackendVehicle[] = [
  {
    id: 'vh-001',
    vehicleNumber: 'MH-04-AB-1234',
    type: 'Tata Ace Gold',
    maxWeightKg: 750,
    maxVolumeCbm: 6.5,
    driverId: 'Amit Singh',
    warehouseId: 'wh-mumbai-01',
    status: 'ON_ROUTE',
  },
  {
    id: 'vh-002',
    vehicleNumber: 'MH-04-CD-5678',
    type: 'Mahindra Bolero Pik-Up',
    maxWeightKg: 1200,
    maxVolumeCbm: 9.2,
    driverId: 'Suresh Kumar',
    warehouseId: 'wh-pune-02',
    status: 'IDLE',
  },
  {
    id: 'vh-003',
    vehicleNumber: 'MH-12-EF-9012',
    type: 'Eicher Pro 1110',
    maxWeightKg: 2500,
    maxVolumeCbm: 18.0,
    warehouseId: 'wh-pune-02',
    status: 'IDLE',
  },
  {
    id: 'vh-004',
    vehicleNumber: 'KA-01-GH-3456',
    type: 'Ashok Leyland Dost+',
    maxWeightKg: 1500,
    maxVolumeCbm: 11.0,
    warehouseId: 'wh-blr-03',
    status: 'MAINTENANCE',
  },
]

const statusConfig: Record<
  BackendVehicleStatus,
  { label: string; class: string; dot: string; icon: React.ElementType }
> = {
  ON_ROUTE: {
    label: 'On Route',
    class: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
    icon: Zap,
  },
  IDLE: {
    label: 'Idle',
    class: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
  },
  MAINTENANCE: {
    label: 'Maintenance',
    class: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
    icon: AlertTriangle,
  },
}

const VehiclesPage: React.FC = () => {
  const { apiMode } = useAuth()
  const [vehicles, setVehicles] = useState<BackendVehicle[]>(FALLBACK_VEHICLES)
  const [warehouses, setWarehouses] = useState<BackendWarehouse[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | BackendVehicleStatus>('ALL')
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<BackendVehicle | null>(null)
  const [saving, setSaving] = useState(false)

  const [vehicleNumber, setVehicleNumber] = useState('')
  const [type, setType] = useState('Tata Ace Gold')
  const [maxWeightKg, setMaxWeightKg] = useState('1000')
  const [maxVolumeCbm, setMaxVolumeCbm] = useState('8.5')
  const [warehouseId, setWarehouseId] = useState('wh-mumbai-01')
  const [driverId, setDriverId] = useState('')
  const [status, setStatus] = useState<BackendVehicleStatus>('IDLE')

  const notify = useCallback((text: string, error = false) => {
    setToast({ text, error })
    setTimeout(() => setToast(null), 3500)
  }, [])

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const [vRes, wRes] = await Promise.all([vehiclesApi.list(), warehousesApi.list()])
        if (!mounted) return
        if (vRes.length > 0) setVehicles(vRes)
        if (wRes.length > 0) setWarehouses(wRes)
      } catch {
        // Fallback to FALLBACK_VEHICLES
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [apiMode])

  const warehouseNameById = (id?: string) =>
    warehouses.find(w => w.id === id)?.name ?? id ?? 'Unassigned Hub'

  const filtered = vehicles.filter(v => {
    const q = search.trim().toLowerCase()
    const matchSearch =
      !q ||
      (v.vehicleNumber ?? v.id).toLowerCase().includes(q) ||
      v.type.toLowerCase().includes(q) ||
      (v.driverId ?? '').toLowerCase().includes(q)
    const matchStatus = statusFilter === 'ALL' || v.status === statusFilter
    return matchSearch && matchStatus
  })

  const openAddModal = () => {
    setEditing(null)
    setVehicleNumber('')
    setType('Tata Ace Gold')
    setMaxWeightKg('1000')
    setMaxVolumeCbm('8.5')
    setWarehouseId(warehouses[0]?.id ?? 'wh-mumbai-01')
    setDriverId('')
    setStatus('IDLE')
    setModalOpen(true)
  }

  const openEditModal = (v: BackendVehicle) => {
    setEditing(v)
    setVehicleNumber(v.vehicleNumber)
    setType(v.type)
    setMaxWeightKg(String(v.maxWeightKg))
    setMaxVolumeCbm(String(v.maxVolumeCbm))
    setWarehouseId(v.warehouseId ?? '')
    setDriverId(v.driverId ?? '')
    setStatus(v.status)
    setModalOpen(true)
  }

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!vehicleNumber.trim() || !type.trim()) {
      notify('Vehicle number and model type are required.', true)
      return
    }

    const payload = {
      vehicleNumber: vehicleNumber.trim().toUpperCase(),
      type: type.trim(),
      maxWeightKg: Math.max(100, Number(maxWeightKg) || 750),
      maxVolumeCbm: Math.max(1, Number(maxVolumeCbm) || 6.5),
      warehouseId: warehouseId || undefined,
      driverId: driverId.trim() || undefined,
      status,
    }

    setSaving(true)
    try {
      if (editing) {
        const updated = await vehiclesApi.update(editing.id, payload)
        setVehicles(prev => prev.map(v => (v.id === editing.id ? updated : v)))
        notify(`Updated vehicle ${updated.vehicleNumber}.`)
      } else {
        const created = await vehiclesApi.create(payload)
        setVehicles(prev => [...prev, created])
        notify(`Registered vehicle ${created.vehicleNumber}.`)
      }
      setModalOpen(false)
    } catch (err) {
      if (isNetworkError(err)) {
        if (editing) {
          const updated: BackendVehicle = { ...editing, ...payload }
          setVehicles(prev => prev.map(v => (v.id === editing.id ? updated : v)))
          notify(`Updated vehicle ${updated.vehicleNumber} (Demo).`)
        } else {
          const created: BackendVehicle = { id: `vh-${Date.now()}`, ...payload }
          setVehicles(prev => [...prev, created])
          notify(`Added vehicle ${created.vehicleNumber} (Demo).`)
        }
        setModalOpen(false)
      } else {
        notify(extractApiErrorMessage(err, 'Failed to save vehicle.'), true)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteVehicle = async (v: BackendVehicle) => {
    try {
      await vehiclesApi.remove(v.id)
      setVehicles(prev => prev.filter(item => item.id !== v.id))
      notify(`Removed vehicle ${v.vehicleNumber}.`)
    } catch (err) {
      if (isNetworkError(err)) {
        setVehicles(prev => prev.filter(item => item.id !== v.id))
        notify(`Removed vehicle ${v.vehicleNumber} (Demo).`)
      } else {
        notify(extractApiErrorMessage(err, 'Could not delete vehicle.'), true)
      }
    }
  }

  const counts = {
    all: vehicles.length,
    onRoute: vehicles.filter(v => v.status === 'ON_ROUTE').length,
    idle: vehicles.filter(v => v.status === 'IDLE').length,
    maintenance: vehicles.filter(v => v.status === 'MAINTENANCE').length,
  }

  return (
    <div className="space-y-5 max-w-[1400px]">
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
          <h1 className="text-2xl font-bold text-slate-800">Fleet Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {vehicles.length} vehicles · {loading ? 'Syncing…' : 'Live Fleet Directory'}
          </p>
        </div>
        <button
          id="vehicles-add-btn"
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-all shadow-lg shadow-blue-500/25"
        >
          <Plus className="w-4 h-4" />
          Add Vehicle
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Fleet', count: counts.all, color: 'bg-slate-50 text-slate-700 border-slate-200', filter: 'ALL' as const },
          { label: 'On Route', count: counts.onRoute, color: 'bg-blue-50 text-blue-700 border-blue-200', filter: 'ON_ROUTE' as const },
          { label: 'Idle', count: counts.idle, color: 'bg-emerald-50 text-emerald-700 border-emerald-200', filter: 'IDLE' as const },
          { label: 'Maintenance', count: counts.maintenance, color: 'bg-amber-50 text-amber-700 border-amber-200', filter: 'MAINTENANCE' as const },
        ].map(chip => (
          <button
            key={chip.label}
            type="button"
            onClick={() => setStatusFilter(chip.filter)}
            className={`flex items-center justify-between p-3 rounded-xl border text-sm font-semibold transition-all ${chip.color} ${
              statusFilter === chip.filter ? 'ring-2 ring-blue-500/40 ring-offset-1' : 'hover:opacity-80'
            }`}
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
            placeholder="Search trucks, models…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white w-64 transition-all"
          />
        </div>

        <span className="text-sm text-slate-400 sm:ml-auto">
          Showing {filtered.length} of {vehicles.length} vehicles
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map(v => {
          const sc = statusConfig[v.status] ?? statusConfig.IDLE
          return (
            <div
              key={v.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">{v.type}</p>
                  <h3 className="text-base font-bold text-slate-800 font-mono">{v.vehicleNumber || v.id}</h3>
                </div>
                <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${sc.class}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${sc.dot} ${v.status === 'ON_ROUTE' ? 'animate-pulse' : ''}`} />
                  {sc.label}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-slate-400">Max Weight</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">{v.maxWeightKg} kg</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-slate-400">Max Volume</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">{v.maxVolumeCbm} m³</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 py-3 border-t border-slate-100">
                <div className="w-7 h-7 bg-slate-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <User className="w-3.5 h-3.5 text-slate-500" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-700 truncate">
                    {v.driverId ? `Driver: ${v.driverId}` : 'Unassigned Driver'}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">{warehouseNameById(v.warehouseId)}</p>
                </div>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => openEditModal(v)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-blue-600 border border-blue-200 hover:bg-blue-50 transition-colors"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteVehicle(v)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50 transition-colors"
                  aria-label={`Delete ${v.vehicleNumber || v.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-20 text-slate-400 bg-white rounded-2xl border border-slate-200">
          <Truck className="w-10 h-10 mx-auto mb-3 opacity-20" />
          <p className="font-medium text-slate-500">No vehicles match your filter</p>
        </div>
      )}

      {/* Add / Edit Vehicle Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="relative z-[10000] w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <h3 className="text-base font-bold">
                {editing ? `Edit ${editing.vehicleNumber}` : 'Register Fleet Vehicle'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Registration Number</label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={e => setVehicleNumber(e.target.value)}
                  placeholder="MH-04-XY-7890"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Model / Type</label>
                <input
                  type="text"
                  value={type}
                  onChange={e => setType(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Max Weight (kg)</label>
                  <input
                    type="number"
                    value={maxWeightKg}
                    onChange={e => setMaxWeightKg(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Max Volume (m³)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={maxVolumeCbm}
                    onChange={e => setMaxVolumeCbm(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Hub</label>
                  {warehouses.length > 0 ? (
                    <select
                      value={warehouseId}
                      onChange={e => setWarehouseId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 bg-white"
                    >
                      {warehouses.map(w => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={warehouseId}
                      onChange={e => setWarehouseId(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as BackendVehicleStatus)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 bg-white"
                  >
                    <option value="IDLE">IDLE</option>
                    <option value="ON_ROUTE">ON_ROUTE</option>
                    <option value="MAINTENANCE">MAINTENANCE</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Driver ID (optional)</label>
                <input
                  type="text"
                  value={driverId}
                  onChange={e => setDriverId(e.target.value)}
                  placeholder="Optional driver user ID"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editing ? 'Save Vehicle' : 'Add Vehicle'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default VehiclesPage
