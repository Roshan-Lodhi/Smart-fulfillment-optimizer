import React, { useState, useMemo } from 'react'
import {
  Search, Filter, Upload, Eye, Edit2, Trash2,
  ChevronDown, Package, CheckCircle2, Clock, AlertCircle,
} from 'lucide-react'

// ─── Mock Data ────────────────────────────────────────────────────────────────

type OrderStatus = 'Pending' | 'In Transit' | 'Delivered' | 'Failed'

interface Order {
  id: string
  customer: string
  address: string
  city: string
  weight: number
  volume: number
  status: OrderStatus
  date: string
  priority: 'High' | 'Normal' | 'Low'
}

const MOCK_ORDERS: Order[] = [
  { id: 'ORD-2024-001', customer: 'Arjun Sharma',    address: '14 Marine Drive, Colaba',    city: 'Mumbai',   weight: 12.4, volume: 0.85, status: 'Delivered',  date: '2024-06-18', priority: 'Normal' },
  { id: 'ORD-2024-002', customer: 'Priya Nair',      address: '88 FC Road, Shivajinagar',   city: 'Pune',     weight: 5.2,  volume: 0.42, status: 'Pending',    date: '2024-06-19', priority: 'High' },
  { id: 'ORD-2024-003', customer: 'Ravi Patel',      address: '27 Ring Road, Adajan',       city: 'Surat',    weight: 8.9,  volume: 0.61, status: 'In Transit', date: '2024-06-19', priority: 'Normal' },
  { id: 'ORD-2024-004', customer: 'Sunita Rao',      address: '5 MG Road, Camp',            city: 'Nashik',   weight: 3.1,  volume: 0.22, status: 'Delivered',  date: '2024-06-17', priority: 'Low' },
  { id: 'ORD-2024-005', customer: 'Kiran Mehta',     address: '102 Civil Lines, Dharampeth', city: 'Nagpur',  weight: 15.7, volume: 1.10, status: 'Pending',    date: '2024-06-19', priority: 'High' },
  { id: 'ORD-2024-006', customer: 'Deepak Kulkarni', address: '33 Tilak Road, Sadashiv',    city: 'Pune',     weight: 7.3,  volume: 0.55, status: 'Failed',     date: '2024-06-18', priority: 'High' },
]

// ─── Status Config ────────────────────────────────────────────────────────────

const statusConfig: Record<OrderStatus, { label: string; class: string; icon: React.ElementType }> = {
  Delivered:    { label: 'Delivered',    class: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: CheckCircle2 },
  'In Transit': { label: 'In Transit',   class: 'bg-blue-50 text-blue-700 border-blue-200',          icon: Package },
  Pending:      { label: 'Pending',      class: 'bg-amber-50 text-amber-700 border-amber-200',       icon: Clock },
  Failed:       { label: 'Failed',       class: 'bg-red-50 text-red-700 border-red-200',             icon: AlertCircle },
}

const priorityConfig: Record<string, string> = {
  High:   'bg-red-50 text-red-600 border-red-200',
  Normal: 'bg-slate-50 text-slate-600 border-slate-200',
  Low:    'bg-emerald-50 text-emerald-600 border-emerald-200',
}

// ─── Orders Page ──────────────────────────────────────────────────────────────

const OrdersPage: React.FC = () => {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('All')

  const filtered = useMemo(() => {
    return MOCK_ORDERS.filter(order => {
      const matchSearch =
        order.id.toLowerCase().includes(search.toLowerCase()) ||
        order.customer.toLowerCase().includes(search.toLowerCase()) ||
        order.city.toLowerCase().includes(search.toLowerCase())

      const matchStatus = statusFilter === 'All' || order.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [search, statusFilter])

  const statuses = ['All', 'Pending', 'In Transit', 'Delivered', 'Failed']

  const counts = useMemo(() => ({
    total: MOCK_ORDERS.length,
    pending: MOCK_ORDERS.filter(o => o.status === 'Pending').length,
    delivered: MOCK_ORDERS.filter(o => o.status === 'Delivered').length,
    failed: MOCK_ORDERS.filter(o => o.status === 'Failed').length,
  }), [])

  return (
    <div className="space-y-5 max-w-[1400px]">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Order Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">{MOCK_ORDERS.length} total orders · Updated just now</p>
        </div>
        <button className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-all shadow-lg shadow-blue-500/25">
          <Upload className="w-4 h-4" />
          Upload CSV
        </button>
      </div>

      {/* Summary Chips */}
      <div className="flex flex-wrap gap-3">
        {[
          { label: 'Total', count: counts.total,     color: 'bg-blue-50 text-blue-700 border-blue-200' },
          { label: 'Pending', count: counts.pending, color: 'bg-amber-50 text-amber-700 border-amber-200' },
          { label: 'Delivered', count: counts.delivered, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
          { label: 'Failed', count: counts.failed,   color: 'bg-red-50 text-red-700 border-red-200' },
        ].map(chip => (
          <div key={chip.label} className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${chip.color}`}>
            <span>{chip.label}</span>
            <span className="font-bold">{chip.count}</span>
          </div>
        ))}
      </div>

      {/* Table Card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 border-b border-slate-100">
          {/* Search */}
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search orders, customers…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-slate-50 focus:bg-white transition-all"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="pl-8 pr-8 py-2 border border-slate-200 rounded-xl text-sm text-slate-700 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 appearance-none cursor-pointer"
            >
              {statuses.map(s => <option key={s}>{s}</option>)}
            </select>
            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>

          <span className="text-xs text-slate-400 sm:ml-auto">
            {filtered.length} of {MOCK_ORDERS.length} orders
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                {['Order ID', 'Customer', 'Address', 'Weight (kg)', 'Volume (cbm)', 'Priority', 'Status', 'Actions'].map(col => (
                  <th key={col} className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wide whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(order => {
                const sc = statusConfig[order.status]
                const StatusIcon = sc.icon
                return (
                  <tr key={order.id} className="hover:bg-slate-50/60 transition-colors group">
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-mono text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-lg">
                        {order.id}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-semibold text-slate-700">{order.customer}</p>
                      <p className="text-xs text-slate-400">{order.date}</p>
                    </td>
                    <td className="px-4 py-3.5 max-w-[200px]">
                      <p className="text-slate-600 truncate">{order.address}</p>
                      <p className="text-xs text-slate-400">{order.city}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-semibold text-slate-700">{order.weight}</span>
                      <span className="text-slate-400 text-xs ml-1">kg</span>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span className="font-semibold text-slate-700">{order.volume}</span>
                      <span className="text-slate-400 text-xs ml-1">cbm</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-lg border ${priorityConfig[order.priority]}`}>
                        {order.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full border ${sc.class}`}>
                        <StatusIcon className="w-3 h-3" />
                        {sc.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button className="p-1.5 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 transition-colors">
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors">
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
              <p className="text-sm mt-1">Try adjusting your filters</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default OrdersPage
