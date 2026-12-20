import React from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import {
  ClipboardList, Clock, Truck, Activity,
  TrendingUp, TrendingDown, ArrowUpRight,
  Package, AlertTriangle, CheckCircle2,
} from 'lucide-react'

// ─── Mock Data ────────────────────────────────────────────────────────────────

const kpiData = [
  {
    label: 'Total Orders Today',
    value: '142',
    change: '+12%',
    positive: true,
    icon: ClipboardList,
    color: 'blue',
    bg: 'bg-blue-500',
    lightBg: 'bg-blue-50',
    textColor: 'text-blue-600',
    borderColor: 'border-blue-100',
    sub: 'vs. yesterday',
  },
  {
    label: 'Pending Deliveries',
    value: '38',
    change: '-5%',
    positive: false,
    icon: Clock,
    color: 'amber',
    bg: 'bg-amber-500',
    lightBg: 'bg-amber-50',
    textColor: 'text-amber-600',
    borderColor: 'border-amber-100',
    sub: 'awaiting dispatch',
  },
  {
    label: 'Active Vehicles',
    value: '11',
    change: '+2',
    positive: true,
    icon: Truck,
    color: 'emerald',
    bg: 'bg-emerald-500',
    lightBg: 'bg-emerald-50',
    textColor: 'text-emerald-600',
    borderColor: 'border-emerald-100',
    sub: 'of 15 fleet',
  },
  {
    label: 'Truck Utilization',
    value: '87.4%',
    change: '+3.2%',
    positive: true,
    icon: Activity,
    color: 'violet',
    bg: 'bg-violet-500',
    lightBg: 'bg-violet-50',
    textColor: 'text-violet-600',
    borderColor: 'border-violet-100',
    sub: 'avg. capacity',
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

const recentOrders = [
  { id: 'ORD-001', customer: 'Arjun Sharma', city: 'Mumbai', weight: '12.4 kg', status: 'Delivered' },
  { id: 'ORD-002', customer: 'Priya Nair',   city: 'Pune',   weight: '5.2 kg',  status: 'Pending' },
  { id: 'ORD-003', customer: 'Ravi Patel',   city: 'Surat',  weight: '8.9 kg',  status: 'In Transit' },
  { id: 'ORD-004', customer: 'Sunita Rao',   city: 'Nashik', weight: '3.1 kg',  status: 'Delivered' },
  { id: 'ORD-005', customer: 'Kiran Mehta',  city: 'Nagpur', weight: '15.7 kg', status: 'Pending' },
]

const statusStyle: Record<string, string> = {
  Delivered:    'bg-emerald-50 text-emerald-700 border-emerald-200',
  Pending:      'bg-amber-50 text-amber-700 border-amber-200',
  'In Transit': 'bg-blue-50 text-blue-700 border-blue-200',
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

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

// ─── Overview Page ────────────────────────────────────────────────────────────

const ManagerOverview: React.FC = () => {
  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Good morning, Rajesh 👋</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Here's your warehouse operations overview for today.
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-500 shadow-sm">
          <Package className="w-4 h-4 text-blue-500" />
          <span>Warehouse: <strong className="text-slate-700">Mumbai Central</strong></span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpiData.map(({ label, value, change, positive, icon: Icon, bg, lightBg, textColor, borderColor, sub }) => (
          <div
            key={label}
            className={`bg-white border ${borderColor} rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow duration-200`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`w-10 h-10 ${lightBg} rounded-xl flex items-center justify-center`}>
                <Icon className={`w-5 h-5 ${textColor}`} />
              </div>
              <span className={`flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-lg ${
                positive
                  ? 'bg-emerald-50 text-emerald-600'
                  : 'bg-red-50 text-red-500'
              }`}>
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
              <p className="text-xs text-slate-400 mt-0.5">Orders delivered vs. pending — last 7 days</p>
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
                formatter={(value) => (
                  <span className="text-slate-600 capitalize">{value}</span>
                )}
              />
              <Bar dataKey="delivered" name="Delivered" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="pending"   name="Pending"   fill="#fbbf24" radius={[4, 4, 0, 0]} />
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
              <div key={order.id} className="flex items-center justify-between gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-700 truncate">{order.customer}</p>
                  <p className="text-xs text-slate-400 truncate">{order.id} · {order.city}</p>
                </div>
                <span className={`flex-shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${statusStyle[order.status] ?? ''}`}>
                  {order.status}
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
          <p className="text-sm font-semibold text-amber-800">3 vehicles approaching capacity limit</p>
          <p className="text-xs text-amber-600 mt-0.5">
            Trucks TN-04, TN-07, and TN-11 are at over 90% weight capacity. Consider redistributing loads before dispatch.
          </p>
        </div>
        <button className="flex-shrink-0 ml-auto text-xs font-semibold text-amber-700 hover:text-amber-900 transition-colors">
          View →
        </button>
      </div>
    </div>
  )
}

export default ManagerOverview
