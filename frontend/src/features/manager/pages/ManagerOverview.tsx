import React, { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import {
  ClipboardList, Clock, Truck, Activity,
  TrendingUp, TrendingDown, ArrowUpRight,
  Package, AlertTriangle, Loader2,
} from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import {
  BackendAnalyticsSummary,
  BackendOrder,
  analyticsApi,
  ordersApi,
  warehousesApi,
} from '../../../services/api'

// ─── Fallback Mock Data ───────────────────────────────────────────────────────

const FALLBACK_KPI_DATA = [
  {
    label: 'Total Orders Today',
    value: '142',
    change: '+12%',
    positive: true,
    icon: ClipboardList,
    lightBg: 'bg-blue-50',
    textColor: 'text-blue-600',
    borderColor: 'border-blue-100',
    sub: 'across regional hubs',
  },
  {
    label: 'Pending Deliveries',
    value: '38',
    change: '-5%',
    positive: false,
    icon: Clock,
    lightBg: 'bg-amber-50',
    textColor: 'text-amber-600',
    borderColor: 'border-amber-100',
    sub: 'awaiting dispatch',
  },
  {
    label: 'Fleet Utilization',
    value: '73.3%',
    change: '11 / 15',
    positive: true,
    icon: Truck,
    lightBg: 'bg-emerald-50',
    textColor: 'text-emerald-600',
    borderColor: 'border-emerald-100',
    sub: 'active vehicles on route',
  },
  {
    label: 'Optimization Profit',
    value: '₹1.04L',
    change: '+18%',
    positive: true,
    icon: Activity,
    lightBg: 'bg-violet-50',
    textColor: 'text-violet-600',
    borderColor: 'border-violet-100',
    sub: 'penalties & fuel saved',
  },
]

const chartData = [
  { day: 'Mon', delivered: 28, pending: 8 },
  { day: 'Tue', delivered: 35, pending: 12 },
  { day: 'Wed', delivered: 22, pending: 15 },
  { day: 'Thu', delivered: 41, pending: 6 },
  { day: 'Fri', delivered: 38, pending: 10 },
  { day: 'Sat', delivered: 30, pending: 7 },
  { day: 'Sun', delivered: 15, pending: 5 },
]

const FALLBACK_RECENT_ORDERS = [
  { id: 'ORD-001', customer: 'Arjun Sharma', city: 'Mumbai', status: 'Delivered' },
  { id: 'ORD-002', customer: 'Priya Nair', city: 'Pune', status: 'Pending' },
  { id: 'ORD-003', customer: 'Ravi Patel', city: 'Surat', status: 'In Transit' },
  { id: 'ORD-004', customer: 'Sunita Rao', city: 'Nashik', status: 'Delivered' },
  { id: 'ORD-005', customer: 'Kiran Mehta', city: 'Nagpur', status: 'Pending' },
]

const statusStyle: Record<string, string> = {
  Delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  DELIVERED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  PACKED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Transit': 'bg-blue-50 text-blue-700 border-blue-200',
  OUT_FOR_DELIVERY: 'bg-blue-50 text-blue-700 border-blue-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-xl p-3 text-sm">
      <p className="font-bold text-slate-700 mb-2">{label}</p>
      {payload.map((entry: any) => (
        <p key={entry.name} style={{ color: entry.fill }} className="font-medium">
          {entry.name}: <span className="text-slate-700">{entry.value}</span>
        </p>
      ))}
    </div>
  )
}

const ManagerOverview: React.FC = () => {
  const { user, apiMode } = useAuth()
  const [summary, setSummary] = useState<BackendAnalyticsSummary | null>(null)
  const [recentOrders, setRecentOrders] = useState(FALLBACK_RECENT_ORDERS)
  const [hubName, setHubName] = useState('Mumbai Port Hub')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const loadOverview = async () => {
      try {
        const [analyticsRes, ordersRes, warehousesRes] = await Promise.all([
          analyticsApi.summary(),
          ordersApi.list(),
          warehousesApi.list(),
        ])
        if (!mounted) return
        setSummary(analyticsRes)

        if (warehousesRes.length > 0) {
          setHubName(warehousesRes[0].name)
        }

        if (ordersRes.length > 0) {
          setRecentOrders(
            ordersRes.slice(0, 5).map((o: BackendOrder) => ({
              id: o.trackingCode,
              customer: o.customerName,
              city: o.address,
              status: o.status,
            }))
          )
        }
      } catch {
        // Fallback seamlessly to mock KPIs
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadOverview()
    return () => {
      mounted = false
    }
  }, [apiMode])

  const kpiCards = summary
    ? [
        {
          label: 'Total Orders',
          value: String(summary.totalOrders),
          change: `${summary.ordersByStatus?.DELIVERED ?? 0} delivered`,
          positive: true,
          icon: ClipboardList,
          lightBg: 'bg-blue-50',
          textColor: 'text-blue-600',
          borderColor: 'border-blue-100',
          sub: `${summary.ordersByStatus?.OUT_FOR_DELIVERY ?? 0} out for delivery`,
        },
        {
          label: 'Pending Orders',
          value: String(summary.ordersByStatus?.PENDING ?? 0),
          change: `${summary.ordersByStatus?.PACKED ?? 0} packed`,
          positive: (summary.ordersByStatus?.PENDING ?? 0) === 0,
          icon: Clock,
          lightBg: 'bg-amber-50',
          textColor: 'text-amber-600',
          borderColor: 'border-amber-100',
          sub: 'ready for DP route planner',
        },
        {
          label: 'Fleet Utilization',
          value: `${summary.fleetUtilizationPct}%`,
          change: `${summary.vehiclesOnRoute} / ${summary.totalVehicles}`,
          positive: true,
          icon: Truck,
          lightBg: 'bg-emerald-50',
          textColor: 'text-emerald-600',
          borderColor: 'border-emerald-100',
          sub: `${summary.vehiclesIdle} idle · ${summary.vehiclesMaintenance} maintenance`,
        },
        {
          label: 'Optimization Profit',
          value: `₹${Math.round(summary.totalProfit).toLocaleString()}`,
          change: `${summary.totalOptimizationRuns} runs`,
          positive: true,
          icon: Activity,
          lightBg: 'bg-violet-50',
          textColor: 'text-violet-600',
          borderColor: 'border-violet-100',
          sub: `₹${Math.round(summary.totalPenaltySaved).toLocaleString()} SLA penalties saved`,
        },
      ]
    : FALLBACK_KPI_DATA

  const firstName = user?.name?.split(' ')[0] ?? 'Rajesh'

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Good day, {firstName} 👋</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Here&apos;s your warehouse operations overview for today.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-500 shadow-sm">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-blue-500" />
          ) : (
            <Package className="w-4 h-4 text-blue-500" />
          )}
          <span>
            Warehouse: <strong className="text-slate-700">{hubName}</strong>
          </span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiCards.map(({ label, value, change, positive, icon: Icon, lightBg, textColor, borderColor, sub }) => (
          <div
            key={label}
            className={`bg-white border ${borderColor} rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow duration-200`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`w-10 h-10 ${lightBg} rounded-xl flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${textColor}`} />
              </div>
              <span
                className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg ${
                  positive ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-700'
                }`}
              >
                {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {change}
              </span>
            </div>
            <p className="text-3xl font-bold text-slate-800 mb-0.5">{value}</p>
            <p className="text-sm font-medium text-slate-600">{label}</p>
            <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
          </div>
        ))}
      </div>

      {/* Chart + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Bar Chart */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-800">Delivery Performance</h3>
              <p className="text-xs text-slate-400 mt-0.5">Orders delivered vs. pending — weekly trend</p>
            </div>
            <span className="px-3 py-1.5 bg-blue-50 text-blue-600 text-xs font-semibold rounded-lg border border-blue-100">
              Weekly
            </span>
          </div>

          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData} barCategoryGap="30%" barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="day"
                tick={{ fill: '#94a3b8', fontSize: 12, fontWeight: 500 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: '#94a3b8', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} />
              <Legend
                wrapperStyle={{ fontSize: '12px', fontWeight: 600, paddingTop: '12px' }}
                formatter={value => <span className="text-slate-600 capitalize">{value}</span>}
              />
              <Bar dataKey="delivered" name="Delivered" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pending" name="Pending" fill="#fbbf24" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent Orders */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-slate-800">Recent Orders</h3>
              <p className="text-xs text-slate-400 mt-0.5">Latest 5 orders</p>
            </div>
            <ArrowUpRight className="w-4 h-4 text-slate-400" />
          </div>

          <div className="space-y-3">
            {recentOrders.map(order => (
              <div
                key={order.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-700 truncate">{order.customer}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {order.id} · {order.city}
                  </p>
                </div>
                <span
                  className={`flex-shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
                    statusStyle[order.status] ?? 'bg-slate-50 text-slate-600 border-slate-200'
                  }`}
                >
                  {order.status.replace(/_/g, ' ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Alert Banner */}
      <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
        <AlertTriangle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-amber-800">
            {summary
              ? `${summary.ordersByStatus?.PENDING ?? 0} pending orders queued for optimization`
              : '3 vehicles approaching capacity limit'}
          </p>
          <p className="text-xs text-amber-600 mt-0.5">
            Open Route Planning to run 2D Knapsack + Held-Karp TSP optimization and dispatch orders live.
          </p>
        </div>
      </div>
    </div>
  )
}

export default ManagerOverview
