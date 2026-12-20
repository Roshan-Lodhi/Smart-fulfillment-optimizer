import React, { useState } from 'react'
import {
  Warehouse,
  Plus,
  Truck,
  UserCheck,
  MapPin,
  Package,
  X,
} from 'lucide-react'
import { WarehouseHub, WarehouseStatus } from '../adminData'

interface WarehousesTabProps {
  warehouses: WarehouseHub[]
  onAddWarehouse: (hub: Omit<WarehouseHub, 'id'>) => void
}

const STATUS_BADGES: Record<WarehouseStatus, string> = {
  Operational: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  'High Load': 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  Maintenance: 'bg-red-500/20 text-red-300 border-red-500/40',
}

const WarehousesTab: React.FC<WarehousesTabProps> = ({ warehouses, onAddWarehouse }) => {
  const [modalOpen, setModalOpen] = useState(false)

  // Modal form state
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [city, setCity] = useState('')
  const [managerName, setManagerName] = useState('')
  const [activeFleet, setActiveFleet] = useState('14')
  const [totalFleetCapacity, setTotalFleetCapacity] = useState('18')
  const [storageUsedPct, setStorageUsedPct] = useState('62')
  const [status, setStatus] = useState<WarehouseStatus>('Operational')
  const [formError, setFormError] = useState('')

  const resetForm = () => {
    setName('')
    setCode('')
    setCity('')
    setManagerName('')
    setActiveFleet('14')
    setTotalFleetCapacity('18')
    setStorageUsedPct('62')
    setStatus('Operational')
    setFormError('')
  }

  const handleCreateWarehouse = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !city.trim() || !managerName.trim()) {
      setFormError('Please fill in hub name, city, and manager name.')
      return
    }

    const fleet = Math.max(0, Number(activeFleet) || 0)
    const cap = Math.max(fleet, Number(totalFleetCapacity) || fleet || 1)
    const storage = Math.min(100, Math.max(0, Number(storageUsedPct) || 0))
    const hubCode =
      code.trim().toUpperCase() ||
      `${name.trim().slice(0, 3).toUpperCase()}-0${warehouses.length + 1}`

    onAddWarehouse({
      code: hubCode,
      name: name.trim(),
      city: city.trim(),
      managerName: managerName.trim(),
      activeFleet: fleet,
      totalFleetCapacity: cap,
      storageUsedPct: storage,
      status,
      dailyOrders: Math.round(fleet * 16),
    })

    resetForm()
    setModalOpen(false)
  }

  const getCapacityBarColor = (pct: number) => {
    if (pct >= 88) return 'bg-red-500'
    if (pct >= 75) return 'bg-amber-500'
    return 'bg-emerald-500'
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Warehouses Management</h2>
          <p className="text-sm text-slate-300 mt-0.5">
            Monitor regional fulfillment capacity, active fleets, and hub leadership.
          </p>
        </div>

        <button
          id="open-add-warehouse-modal-btn"
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 transition-all active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Add Warehouse
        </button>
      </div>

      {/* Responsive Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {warehouses.map(hub => (
          <div
            key={hub.id}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg hover:border-violet-500/40 transition-all duration-200 flex flex-col justify-between gap-5"
          >
            {/* Top row */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-violet-300 flex-shrink-0">
                  <Warehouse className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white truncate">{hub.name}</h3>
                  </div>
                  <p className="text-xs text-slate-300 flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                    <span className="truncate">{hub.city}</span>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono text-slate-400">{hub.code}</span>
                  </p>
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border flex-shrink-0 ${STATUS_BADGES[hub.status]}`}
              >
                {hub.status}
              </span>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                  <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                  <span>Manager</span>
                </div>
                <p className="text-sm font-semibold text-white truncate">{hub.managerName}</p>
              </div>

              <div className="bg-slate-800/70 border border-slate-700/70 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                  <Truck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Active Fleet</span>
                </div>
                <p className="text-sm font-semibold text-white">
                  {hub.activeFleet}{' '}
                  <span className="text-xs font-normal text-slate-400">
                    / {hub.totalFleetCapacity} trucks
                  </span>
                </p>
              </div>
            </div>

            {/* Storage Capacity Progress Bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-slate-300 flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-slate-400" />
                  Storage Capacity
                </span>
                <span className="font-bold text-white">{hub.storageUsedPct}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700/60">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${getCapacityBarColor(
                    hub.storageUsedPct
                  )}`}
                  style={{ width: `${hub.storageUsedPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Avg. throughput: <span className="text-slate-200 font-medium">{hub.dailyOrders}</span>{' '}
                orders / day
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Add Warehouse Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-warehouse-modal-title"
          onClick={() => {
            resetForm()
            setModalOpen(false)
          }}
        >
          <div
            className="relative z-[10000] w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden animate-fade-in"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-violet-600 to-indigo-600">
              <div className="flex items-center gap-2.5">
                <Warehouse className="w-5 h-5 text-white" />
                <h3 id="add-warehouse-modal-title" className="text-base font-bold text-white">
                  Add Regional Warehouse
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  resetForm()
                  setModalOpen(false)
                }}
                className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWarehouse} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-xs font-medium text-red-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="wh-name" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Hub Name
                  </label>
                  <input
                    id="wh-name"
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g., Chennai East"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 outline-none focus:border-violet-500"
                  />
                </div>
                <div>
                  <label htmlFor="wh-code" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Hub Code
                  </label>
                  <input
                    id="wh-code"
                    type="text"
                    value={code}
                    onChange={e => setCode(e.target.value)}
                    placeholder="CHE-06"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="wh-city" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    City / Region
                  </label>
                  <input
                    id="wh-city"
                    type="text"
                    value={city}
                    onChange={e => setCity(e.target.value)}
                    placeholder="e.g., Chennai, TN"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 outline-none focus:border-violet-500"
                  />
                </div>
                <div>
                  <label htmlFor="wh-manager" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Manager Name
                  </label>
                  <input
                    id="wh-manager"
                    type="text"
                    value={managerName}
                    onChange={e => setManagerName(e.target.value)}
                    placeholder="e.g., Karthik Subramanian"
                    className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="wh-fleet" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Active Fleet
                  </label>
                  <input
                    id="wh-fleet"
                    type="number"
                    min={0}
                    value={activeFleet}
                    onChange={e => setActiveFleet(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>
                <div>
                  <label htmlFor="wh-fleet-cap" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Fleet Cap
                  </label>
                  <input
                    id="wh-fleet-cap"
                    type="number"
                    min={1}
                    value={totalFleetCapacity}
                    onChange={e => setTotalFleetCapacity(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>
                <div>
                  <label htmlFor="wh-storage" className="block text-xs font-semibold text-slate-200 mb-1.5">
                    Storage %
                  </label>
                  <input
                    id="wh-storage"
                    type="number"
                    min={0}
                    max={100}
                    value={storageUsedPct}
                    onChange={e => setStorageUsedPct(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="wh-status" className="block text-xs font-semibold text-slate-200 mb-1.5">
                  Operational Status
                </label>
                <select
                  id="wh-status"
                  value={status}
                  onChange={e => setStatus(e.target.value as WarehouseStatus)}
                  className="w-full px-3.5 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white outline-none focus:border-violet-500"
                >
                  <option value="Operational">Operational</option>
                  <option value="High Load">High Load</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetForm()
                    setModalOpen(false)
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium border border-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  id="submit-add-warehouse-btn"
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 transition-all"
                >
                  Add Warehouse
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default WarehousesTab
