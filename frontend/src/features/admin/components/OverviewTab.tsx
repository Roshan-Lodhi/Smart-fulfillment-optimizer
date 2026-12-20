import React from 'react'
import {
  AreaChart,
  Area,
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
  IndianRupee,
  Warehouse,
  Users,
  Sparkles,
  TrendingUp,
  Activity,
  Route,
  CheckCircle2,
  ShieldAlert,
  Cpu,
} from 'lucide-react'
import {
  AuditLogItem,
  ManagedUser,
  MONTHLY_REVENUE_VS_FUEL,
  RECENT_AUDIT_LOGS,
  WarehouseHub,
} from '../adminData'

interface OverviewTabProps {
  users: ManagedUser[]
  warehouses: WarehouseHub[]
}

const DarkChartTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-3 text-xs">
      <p className="font-bold text-white mb-1.5">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-white">{entry.value}</span>
        </div>
      ))}
    </div>
  )
}

const OverviewTab: React.FC<OverviewTabProps> = ({ users, warehouses }) => {
  const activeHubsCount = warehouses.filter(w => w.status !== 'Maintenance').length
  const activeUsersCount = users.filter(u => u.status === 'Active').length

  const capacityData = warehouses.map(hub => ({
    hub: hub.name.replace(' Central', '').replace(' Port', '').replace(' South', ''),
    utilization: hub.storageUsedPct,
    fleet: hub.activeFleet,
  }))

  const kpis = [
    {
      label: 'Total Platform Revenue',
      value: '₹48.6L',
      delta: '+14.2% MoM',
      sub: 'Q2 cumulative across hubs',
      icon: IndianRupee,
      accent: 'from-violet-500 to-indigo-600',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    },
    {
      label: 'Active Warehouses',
      value: `${activeHubsCount} / ${warehouses.length}`,
      delta: 'Regional Network',
      sub: `${warehouses.reduce((sum, w) => sum + w.activeFleet, 0)} vehicles deployed`,
      icon: Warehouse,
      accent: 'from-sky-500 to-blue-600',
      badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    },
    {
      label: 'Total Registered Users',
      value: String(users.length),
      delta: `${activeUsersCount} Active`,
      sub: `${users.length - activeUsersCount} suspended accounts`,
      icon: Users,
      accent: 'from-emerald-500 to-teal-600',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    },
    {
      label: 'Avg. Optimization Savings',
      value: '22.4%',
      delta: '+3.1% vs baseline',
      sub: 'Held-Karp DP & Nearest Neighbor',
      icon: Sparkles,
      accent: 'from-amber-500 to-orange-600',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    },
  ]

  const getLogIcon = (category: AuditLogItem['category']) => {
    switch (category) {
      case 'optimization':
        return <Route className="w-4 h-4 text-violet-300" />
      case 'delivery':
        return <CheckCircle2 className="w-4 h-4 text-emerald-300" />
      case 'security':
        return <ShieldAlert className="w-4 h-4 text-amber-300" />
      default:
        return <Cpu className="w-4 h-4 text-sky-300" />
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Global Command Center</h2>
          <p className="text-sm text-slate-300 mt-0.5">
            Real-time financial, fleet, and route optimization telemetry across all SFO hubs.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300 self-start sm:self-auto">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          Engine Status: Optimal
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map(({ label, value, delta, sub, icon: Icon, accent, badgeClass }) => (
          <div
            key={label}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg hover:border-slate-700 transition-all duration-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div
                className={`w-11 h-11 rounded-xl bg-gradient-to-br ${accent} flex items-center justify-center shadow-lg flex-shrink-0`}
              >
                <Icon className="w-5 h-5 text-white" />
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeClass}`}
              >
                {delta}
              </span>
            </div>

            <div className="mt-4">
              <p className="text-xs font-medium text-slate-300 uppercase tracking-wider">
                {label}
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-white mt-1 tracking-tight">
                {value}
              </p>
              <p className="text-xs text-slate-400 mt-1">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AreaChart: Monthly Revenue vs. Operational Fuel Cost */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-bold text-white">
                Monthly Revenue vs. Operational Fuel Cost
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Values in INR Lakhs (₹L) — fuel cost trending downward via route optimization
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={MONTHLY_REVENUE_VS_FUEL}
                margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fuelGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="month"
                  stroke="#94a3b8"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <YAxis
                  stroke="#94a3b8"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                  unit="L"
                />
                <Tooltip content={<DarkChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#e2e8f0' }} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue (₹L)"
                  stroke="#8b5cf6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#revGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="fuelCost"
                  name="Fuel Cost (₹L)"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#fuelGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* BarChart: Warehouse Capacity Utilization (%) */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg">
          <div className="flex items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-bold text-white">
                Warehouse Capacity Utilization (%)
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Current storage load percentage across active fulfillment hubs
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={capacityData}
                margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="hub"
                  stroke="#94a3b8"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#94a3b8"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                  unit="%"
                />
                <Tooltip content={<DarkChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#e2e8f0' }} />
                <Bar
                  dataKey="utilization"
                  name="Capacity Used (%)"
                  fill="#38bdf8"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={46}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Audit Logs */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center text-violet-300">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Recent Audit Logs</h3>
              <p className="text-xs text-slate-300">
                Latest system events, solver executions, and compliance actions
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-slate-300 bg-slate-800 border border-slate-700 px-2.5 py-1 rounded-lg">
            Last 24h
          </span>
        </div>

        <div className="divide-y divide-slate-800">
          {RECENT_AUDIT_LOGS.map(log => (
            <div
              key={log.id}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div className="p-2 rounded-xl bg-slate-800 border border-slate-700 flex-shrink-0">
                  {getLogIcon(log.category)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate sm:whitespace-normal">
                    {log.message}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Actor: <span className="text-slate-300 font-medium">{log.actor}</span> · Hub:{' '}
                    <span className="text-slate-300 font-medium">{log.hub}</span>
                  </p>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-300 bg-slate-800/80 px-2.5 py-1 rounded-lg self-start sm:self-center flex-shrink-0">
                {log.timestamp}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default OverviewTab
