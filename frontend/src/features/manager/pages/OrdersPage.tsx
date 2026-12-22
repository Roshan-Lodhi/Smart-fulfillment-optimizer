import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Search,
  Filter,
  Upload,
  Plus,
  Edit2,
  Trash2,
  ChevronDown,
  Package,
  CheckCircle2,
  Clock,
  AlertCircle,
  X,
  Loader2,
} from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import {
  BackendOrder,
  BackendOrderPayload,
  BackendOrderStatus,
  extractApiErrorMessage,
  isNetworkError,
  ordersApi,
} from '../../../services/api'

const FALLBACK_ORDERS: BackendOrder[] = [
  {
    id: 'ord-demo-1',
    trackingCode: 'SFO-TRK-1001',
    customerName: 'Priya Mehta',
    customerEmail: 'customer@sfo.com',
    address: '14 Marine Drive, Colaba, Mumbai',
    latitude: 18.9067,
    longitude: 72.8147,
    weight: 18.5,
    volume: 0.24,
    value: 10500,
    penalty: 2200,
    dueBy: '12:30 PM',
    status: 'OUT_FOR_DELIVERY',
    otp: '4829',
  },
  {
    id: 'ord-demo-2',
    trackingCode: 'SFO-TRK-1003',
    customerName: 'Rohit Sharma',
    customerEmail: 'rohit.sharma@example.in',
    address: 'Sector 17, Vashi, Navi Mumbai',
    latitude: 19.0771,
    longitude: 72.9986,
    weight: 110,
    volume: 0.85,
    value: 12200,
    penalty: 2400,
    dueBy: '12:00 PM',
    status: 'PENDING',
    otp: '1942',
  },
  {
    id: 'ord-demo-3',
    trackingCode: 'SFO-TRK-1004',
    customerName: 'Geeta Iyer',
    customerEmail: 'geeta.iyer@example.in',
    address: 'Hiranandani Gardens, Powai, Mumbai',
    latitude: 19.1176,
    longitude: 72.906,
    weight: 62,
    volume: 0.48,
    value: 7800,
    penalty: 1500,
    dueBy: '11:00 AM',
    status: 'PENDING',
    otp: '5508',
  },
  {
    id: 'ord-demo-4',
    trackingCode: 'SFO-TRK-1009',
    customerName: 'Priya Mehta',
    customerEmail: 'customer@sfo.com',
    address: 'Hindmata Flyover, Dadar East, Mumbai',
    latitude: 19.0178,
    longitude: 72.8478,
    weight: 54,
    volume: 0.44,
    value: 7100,
    penalty: 1400,
    dueBy: '09:45 AM',
    status: 'DELIVERED',
    otp: '2470',
  },
]

const statusConfig: Record<
  BackendOrderStatus,
  { label: string; class: string; icon: React.ElementType }
> = {
  DELIVERED: {
    label: 'Delivered',
    class: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Delivery',
    class: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Package,
  },
  PACKED: {
    label: 'Packed',
    class: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    icon: Package,
  },
  PENDING: {
    label: 'Pending',
    class: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock,
  },
  CANCELLED: {
    label: 'Cancelled',
    class: 'bg-red-50 text-red-700 border-red-200',
    icon: AlertCircle,
  },
}

const SAMPLE_BULK_JSON = `[
  {
    "customerName": "Aarav Deshmukh",
    "customerEmail": "aarav@example.in",
    "address": "Linking Road, Bandra West, Mumbai",
    "latitude": 19.0607,
    "longitude": 72.8362,
    "weight": 42,
    "volume": 0.35,
    "value": 8900,
    "penalty": 1600,
    "dueBy": "02:30 PM"
  },
  {
    "customerName": "Neha Kulkarni",
    "customerEmail": "neha.k@example.in",
    "address": "Kothrud Depot Rd, Pune",
    "latitude": 18.5074,
    "longitude": 73.8077,
    "weight": 68,
    "volume": 0.52,
    "value": 11400,
    "penalty": 2100,
    "dueBy": "04:00 PM"
  }
]`

const OrdersPage: React.FC = () => {
  const { apiMode } = useAuth()
  const [orders, setOrders] = useState<BackendOrder[]>(FALLBACK_ORDERS)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | BackendOrderStatus>('ALL')
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)

  // Create / Edit Modal
  const [formModalOpen, setFormModalOpen] = useState(false)
  const [editingOrder, setEditingOrder] = useState<BackendOrder | null>(null)
  const [saving, setSaving] = useState(false)
  const [customerName, setCustomerName] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [address, setAddress] = useState('')
  const [latitude, setLatitude] = useState('19.0760')
  const [longitude, setLongitude] = useState('72.8777')
  const [weight, setWeight] = useState('45')
  const [volume, setVolume] = useState('0.40')
  const [value, setValue] = useState('8500')
  const [penalty, setPenalty] = useState('1500')
  const [dueBy, setDueBy] = useState('02:00 PM')
  const [status, setStatus] = useState<BackendOrderStatus>('PENDING')

  // Bulk Import Modal
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkText, setBulkText] = useState(SAMPLE_BULK_JSON)
  const [bulkError, setBulkError] = useState<string | null>(null)

  const notify = useCallback((text: string, error = false) => {
    setToast({ text, error })
    setTimeout(() => setToast(null), 3500)
  }, [])

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    try {
      const list = await ordersApi.list()
      setOrders(list)
    } catch {
      // Retain fallback orders in Demo Mode
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders, apiMode])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter(order => {
      const matchSearch =
        !q ||
        order.trackingCode.toLowerCase().includes(q) ||
        order.customerName.toLowerCase().includes(q) ||
        order.customerEmail.toLowerCase().includes(q) ||
        order.address.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'ALL' || order.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [orders, search, statusFilter])

  const counts = useMemo(
    () => ({
      total: orders.length,
      pending: orders.filter(o => o.status === 'PENDING').length,
      delivered: orders.filter(o => o.status === 'DELIVERED').length,
      inTransit: orders.filter(o => o.status === 'OUT_FOR_DELIVERY' || o.status === 'PACKED').length,
    }),
    [orders]
  )

  const openCreateModal = () => {
    setEditingOrder(null)
    setCustomerName('')
    setCustomerEmail('')
    setAddress('')
    setLatitude('19.0760')
    setLongitude('72.8777')
    setWeight('45')
    setVolume('0.40')
    setValue('8500')
    setPenalty('1500')
    setDueBy('02:00 PM')
    setStatus('PENDING')
    setFormModalOpen(true)
  }

  const openEditModal = (order: BackendOrder) => {
    setEditingOrder(order)
    setCustomerName(order.customerName)
    setCustomerEmail(order.customerEmail)
    setAddress(order.address)
    setLatitude(String(order.latitude))
    setLongitude(String(order.longitude))
    setWeight(String(order.weight))
    setVolume(String(order.volume))
    setValue(String(order.value))
    setPenalty(String(order.penalty))
    setDueBy(order.dueBy)
    setStatus(order.status)
    setFormModalOpen(true)
  }

  const handleSaveOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customerName.trim() || !customerEmail.trim() || !address.trim()) {
      notify('Please fill customer name, email, and delivery address.', true)
      return
    }

    const payload: BackendOrderPayload = {
      trackingCode: editingOrder?.trackingCode,
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      address: address.trim(),
      latitude: Number(latitude) || 19.076,
      longitude: Number(longitude) || 72.8777,
      weight: Math.max(0.1, Number(weight) || 10),
      volume: Math.max(0.01, Number(volume) || 0.1),
      value: Math.max(0, Number(value) || 0),
      penalty: Math.max(0, Number(penalty) || 0),
      dueBy: dueBy.trim() || '02:00 PM',
      status,
    }

    setSaving(true)
    try {
      if (editingOrder) {
        const updated = await ordersApi.update(editingOrder.id, payload)
        setOrders(prev => prev.map(o => (o.id === editingOrder.id ? updated : o)))
        notify(`Updated order ${updated.trackingCode}.`)
      } else {
        const created = await ordersApi.create(payload)
        setOrders(prev => [created, ...prev])
        notify(`Created order ${created.trackingCode}.`)
      }
      setFormModalOpen(false)
    } catch (err) {
      if (isNetworkError(err)) {
        if (editingOrder) {
          const updated: BackendOrder = { ...editingOrder, ...payload, status }
          setOrders(prev => prev.map(o => (o.id === editingOrder.id ? updated : o)))
          notify(`Updated order ${updated.trackingCode} (Demo).`)
        } else {
          const created: BackendOrder = {
            id: `ord-${Date.now()}`,
            trackingCode: `SFO-TRK-${Math.floor(1000 + Math.random() * 9000)}`,
            ...payload,
            status,
            otp: '4321',
          }
          setOrders(prev => [created, ...prev])
          notify(`Created order ${created.trackingCode} (Demo).`)
        }
        setFormModalOpen(false)
      } else {
        notify(extractApiErrorMessage(err, 'Failed to save order.'), true)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteOrder = async (order: BackendOrder) => {
    try {
      await ordersApi.remove(order.id)
      setOrders(prev => prev.filter(o => o.id !== order.id))
      notify(`Deleted order ${order.trackingCode}.`)
    } catch (err) {
      if (isNetworkError(err)) {
        setOrders(prev => prev.filter(o => o.id !== order.id))
        notify(`Deleted order ${order.trackingCode} (Demo).`)
      } else {
        notify(extractApiErrorMessage(err, 'Could not delete order.'), true)
      }
    }
  }

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault()
    setBulkError(null)
    let parsed: BackendOrderPayload[]
    try {
      const raw = JSON.parse(bulkText)
      if (!Array.isArray(raw) || raw.length === 0) {
        setBulkError('Please provide a non-empty JSON array of orders.')
        return
      }
      parsed = raw
    } catch {
      setBulkError('Invalid JSON syntax.')
      return
    }

    setSaving(true)
    try {
      const created = await ordersApi.bulkImport(parsed)
      setOrders(prev => [...created, ...prev])
      setBulkOpen(false)
      notify(`Imported ${created.length} orders into MongoDB.`)
    } catch (err) {
      if (isNetworkError(err)) {
        const demoImported: BackendOrder[] = parsed.map((p, idx) => ({
          id: `ord-bulk-${Date.now()}-${idx}`,
          trackingCode: p.trackingCode || `SFO-BLK-${Math.floor(1000 + Math.random() * 9000)}`,
          customerName: p.customerName,
          customerEmail: p.customerEmail,
          address: p.address,
          latitude: p.latitude,
          longitude: p.longitude,
          weight: p.weight,
          volume: p.volume,
          value: p.value,
          penalty: p.penalty,
          dueBy: p.dueBy,
          status: p.status ?? 'PENDING',
          otp: '5678',
        }))
        setOrders(prev => [...demoImported, ...prev])
        setBulkOpen(false)
        notify(`Imported ${demoImported.length} orders (Demo).`)
      } else {
        setBulkError(extractApiErrorMessage(err, 'Bulk import failed.'))
      }
    } finally {
      setSaving(false)
    }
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
          <h1 className="text-2xl font-bold text-slate-800">Order Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {orders.length} total orders · {loading ? 'Syncing…' : 'Up to date'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="orders-bulk-import-btn"
            type="button"
            onClick={() => setBulkOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm rounded-xl border border-slate-200 transition-all"
          >
            <Upload className="w-4 h-4 text-blue-600" />
            Bulk Import
          </button>

          <button
            id="orders-create-btn"
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-all shadow-lg shadow-blue-500/25"
          >
            <Plus className="w-4 h-4" />
            Create Order
          </button>
        </div>
      </div>

      {/* Summary Chips */}
      <div className="flex flex-wrap gap-3">
        {[
          { label: 'Total', count: counts.total, color: 'bg-blue-50 text-blue-700 border-blue-200' },
          { label: 'Pending', count: counts.pending, color: 'bg-amber-50 text-amber-700 border-amber-200' },
          { label: 'In Transit', count: counts.inTransit, color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
          { label: 'Delivered', count: counts.delivered, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
        ].map(chip => (
          <div key={chip.label} className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${chip.color}`}>
            <span>{chip.label}</span>
            <span className="font-bold">{chip.count}</span>
          </div>
        ))}
      </div>

      {/* Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 border-b border-slate-100">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search orders, customers…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-slate-50 focus:bg-white transition-all"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as 'ALL' | BackendOrderStatus)}
              className="pl-8 pr-8 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 appearance-none cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="PACKED">Packed</option>
              <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          <span className="text-xs text-slate-400 sm:ml-auto">
            {filtered.length} of {orders.length} orders
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                {['Tracking Code', 'Customer', 'Address', 'Load', 'Value / SLA', 'Status', 'Actions'].map(col => (
                  <th key={col} className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(order => {
                const sc = statusConfig[order.status] ?? statusConfig.PENDING
                const StatusIcon = sc.icon
                return (
                  <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg">
                        {order.trackingCode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-700">{order.customerName}</p>
                      <p className="text-xs text-slate-400">{order.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3.5 max-w-[220px]">
                      <p className="text-slate-600 truncate">{order.address}</p>
                      <p className="text-xs text-slate-400">Due {order.dueBy}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">{order.weight} kg</span> · {order.volume} m³
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                      <p className="font-semibold text-emerald-700">₹{Math.round(order.value).toLocaleString()}</p>
                      <p className="text-amber-600">+₹{Math.round(order.penalty).toLocaleString()} SLA</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${sc.class}`}>
                        <StatusIcon className="w-3 h-3" />
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(order)}
                          aria-label={`Edit ${order.trackingCode}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteOrder(order)}
                          aria-label={`Delete ${order.trackingCode}`}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <Search className="w-8 h-8 mx-auto mb-3 opacity-30" />
              <p className="font-medium text-slate-500">No orders match your search</p>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Order Modal */}
      {formModalOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setFormModalOpen(false)}
        >
          <div
            className="relative z-[10000] w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <h3 className="text-base font-bold">
                {editingOrder ? `Edit Order ${editingOrder.trackingCode}` : 'Create New Order'}
              </h3>
              <button
                type="button"
                onClick={() => setFormModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveOrder} className="p-6 space-y-3.5 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Customer Email</label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={e => setCustomerEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Delivery Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  required
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={weight}
                    onChange={e => setWeight(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Volume (m³)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={volume}
                    onChange={e => setVolume(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Value (₹)</label>
                  <input
                    type="number"
                    value={value}
                    onChange={e => setValue(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Penalty (₹)</label>
                  <input
                    type="number"
                    value={penalty}
                    onChange={e => setPenalty(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={latitude}
                    onChange={e => setLatitude(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={longitude}
                    onChange={e => setLongitude(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Due By</label>
                  <input
                    type="text"
                    value={dueBy}
                    onChange={e => setDueBy(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm text-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value as BackendOrderStatus)}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-xl text-sm text-slate-800 bg-white"
                  >
                    <option value="PENDING">PENDING</option>
                    <option value="PACKED">PACKED</option>
                    <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                    <option value="DELIVERED">DELIVERED</option>
                    <option value="CANCELLED">CANCELLED</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-2 disabled:opacity-60"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingOrder ? 'Save Changes' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {bulkOpen && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          onClick={() => setBulkOpen(false)}
        >
          <div
            className="relative z-[10000] w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
              <h3 className="text-base font-bold">Bulk JSON Order Import</h3>
              <button
                type="button"
                onClick={() => setBulkOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBulkImport} className="p-6 space-y-4">
              {bulkError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {bulkError}
                </div>
              )}

              <textarea
                rows={10}
                value={bulkText}
                onChange={e => setBulkText(e.target.value)}
                className="w-full p-3 font-mono text-xs border border-slate-200 rounded-xl bg-slate-50 text-slate-800 outline-none focus:border-blue-500"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setBulkOpen(false)}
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
                  Import Orders
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default OrdersPage
