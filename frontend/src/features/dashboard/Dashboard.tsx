import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Package, Truck, TrendingUp, TrendingDown, DollarSign,
  MapPin, Fuel, Clock, Activity, BarChart2, AlertTriangle
} from 'lucide-react'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { dashboardApi } from '../../api'
import { DashboardData } from '../../types'
import clsx from 'clsx'

// ─── KPI Card ─────────────────────────────────────────────────────────────────

interface KPICardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: React.ElementType
  color: string
  trend?: number
  delay?: number
}

const KPICard: React.FC<KPICardProps> = ({ title, value, subtitle, icon: Icon, color, trend, delay = 0 }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.4 }}
    className="glass-card-hover p-5"
  >
    <div className="flex items-start justify-between mb-3">
      <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center', color)}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      {trend !== undefined && (
        <div className={clsx(
          'flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full',
          trend >= 0 ? 'text-emerald-400 bg-emerald-500/10' : 'text-red-400 bg-red-500/10'
        )}>
          {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
          {Math.abs(trend)}%
        </div>
      )}
    </div>
    <div>
      <p className="text-2xl font-bold text-slate-100 leading-none">{value}</p>
      <p className="text-sm font-medium text-dark-400 mt-1.5">{title}</p>
      {subtitle && <p className="text-xs text-dark-500 mt-0.5">{subtitle}</p>}
    </div>
  </motion.div>
)

// ─── Mock chart data ─────────────────────────────────────────────────────────

const revenueData = [
  { day: 'Mon', revenue: 45000, fuel: 8200, profit: 36800 },
  { day: 'Tue', revenue: 52000, fuel: 9100, profit: 42900 },
  { day: 'Wed', revenue: 38000, fuel: 7400, profit: 30600 },
  { day: 'Thu', revenue: 67000, fuel: 11300, profit: 55700 },
  { day: 'Fri', revenue: 71000, fuel: 12800, profit: 58200 },
  { day: 'Sat', revenue: 58000, fuel: 9600, profit: 48400 },
  { day: 'Sun', revenue: 43000, fuel: 7900, profit: 35100 },
]

const orderStatusData = [
  { name: 'Delivered', value: 1248, color: '#10b981' },
  { name: 'In Transit', value: 342, color: '#3b82f6' },
  { name: 'Pending', value: 186, color: '#f59e0b' },
  { name: 'Rejected', value: 47, color: '#ef4444' },
]

const utilizationData = [
  { name: 'Mon', weight: 82, volume: 75 },
  { name: 'Tue', weight: 91, volume: 88 },
  { name: 'Wed', weight: 68, volume: 72 },
  { name: 'Thu', weight: 95, volume: 91 },
  { name: 'Fri', weight: 88, volume: 84 },
  { name: 'Sat', weight: 79, volume: 76 },
  { name: 'Sun', weight: 65, volume: 61 },
]

const customTooltipStyle = {
  backgroundColor: 'rgba(15, 23, 42, 0.95)',
  border: '1px solid rgba(71, 85, 105, 0.5)',
  borderRadius: 12,
  color: '#e2e8f0',
  fontSize: 12,
}

// ─── Loading Skeleton ──────────────────────────────────────────────────────────

const LoadingSkeleton: React.FC = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {[...Array(8)].map((_, i) => (
        <div key={i} className="glass-card p-5 h-28 skeleton" />
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 glass-card h-64 skeleton" />
      <div className="glass-card h-64 skeleton" />
    </div>
  </div>
)

// ─── Dashboard Page ───────────────────────────────────────────────────────────

const Dashboard: React.FC = () => {
  const { data: dashboard, isLoading, error } = useQuery<DashboardData>({
    queryKey: ['dashboard'],
    queryFn: dashboardApi.getDashboard,
    refetchInterval: 30000,
  })

  if (isLoading) return (
    <div className="p-6">
      <LoadingSkeleton />
    </div>
  )

  if (error) return (
    <div className="p-6 flex items-center justify-center h-64">
      <div className="glass-card p-8 text-center max-w-md">
        <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto mb-3" />
        <h2 className="text-lg font-semibold text-slate-200 mb-2">Backend Offline</h2>
        <p className="text-sm text-slate-400">Could not connect to Spring Boot backend at port 8080.</p>
        <p className="text-xs text-slate-500 mt-2">Showing sample dashboard data below.</p>
      </div>
    </div>
  )

  const d = dashboard || {
    totalOrders: 1823, pendingOrders: 186, inTransitOrders: 342,
    deliveredOrders: 1248, rejectedOrders: 47,
    totalRevenue: 374000, totalFuelCost: 66300, totalPenaltySaved: 28400,
    estimatedProfit: 307700, profitMargin: 82.3,
    totalVehicles: 24, activeVehicles: 18, totalDrivers: 32, activeDrivers: 18,
    totalWarehouses: 3, totalDistanceKm: 8420,
    averageWeightUtilization: 83.6, averageVolumeUtilization: 79.4,
    totalOptimizationRuns: 147, todayOrders: 94, todayDeliveries: 67,
    todayRevenue: 52000, todayDistance: 1240,
  }

  return (
    <div className="p-6 space-y-6 overflow-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold text-slate-100">
            Operations <span className="gradient-text">Dashboard</span>
          </h1>
          <p className="text-sm text-dark-400 mt-0.5">
            Real-time logistics intelligence — Updated {new Date().toLocaleTimeString()}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="pulse-dot bg-emerald-500" />
          <span className="text-xs text-emerald-400 font-medium">Live</span>
        </div>
      </motion.div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Orders" value={d.totalOrders.toLocaleString()} subtitle={`${d.todayOrders} today`}
          icon={Package} color="bg-blue-600" trend={12} delay={0} />
        <KPICard title="Delivered" value={d.deliveredOrders.toLocaleString()} subtitle={`${d.todayDeliveries} today`}
          icon={Activity} color="bg-emerald-600" trend={8} delay={0.05} />
        <KPICard title="In Transit" value={d.inTransitOrders.toLocaleString()} subtitle={`${d.activeVehicles} vehicles`}
          icon={Truck} color="bg-amber-600" delay={0.1} />
        <KPICard title="Pending" value={d.pendingOrders.toLocaleString()} subtitle="Awaiting dispatch"
          icon={Clock} color="bg-purple-600" delay={0.15} />

        <KPICard title="Total Revenue" value={`₹${(d.totalRevenue / 1000).toFixed(0)}k`} subtitle="All routes"
          icon={DollarSign} color="bg-emerald-600" trend={15} delay={0.2} />
        <KPICard title="Fuel Cost" value={`₹${(d.totalFuelCost / 1000).toFixed(0)}k`} subtitle={`${d.totalDistanceKm.toFixed(0)}km total`}
          icon={Fuel} color="bg-red-600" trend={-3} delay={0.25} />
        <KPICard title="Penalty Saved" value={`₹${(d.totalPenaltySaved / 1000).toFixed(0)}k`} subtitle="via optimization"
          icon={TrendingUp} color="bg-cyan-600" trend={22} delay={0.3} />
        <KPICard title="Net Profit" value={`₹${(d.estimatedProfit / 1000).toFixed(0)}k`} subtitle={`${d.profitMargin.toFixed(1)}% margin`}
          icon={BarChart2} color="bg-primary-600" trend={18} delay={0.35} />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue chart */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 glass-card p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Revenue vs Cost — Last 7 Days</h3>
            <span className="badge badge-success">+15% vs last week</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={revenueData}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="profGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(71,85,105,0.3)" />
              <XAxis dataKey="day" stroke="#475569" tick={{ fontSize: 11 }} />
              <YAxis stroke="#475569" tick={{ fontSize: 11 }} tickFormatter={v => `₹${v/1000}k`} />
              <Tooltip contentStyle={customTooltipStyle} formatter={(v: number) => [`₹${v.toLocaleString()}`, '']} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#3b82f6" fill="url(#revGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="profit" name="Profit" stroke="#10b981" fill="url(#profGrad)" strokeWidth={2} />
              <Area type="monotone" dataKey="fuel" name="Fuel Cost" stroke="#ef4444" fill="none" strokeWidth={1.5} strokeDasharray="4 2" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Order Status pie */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.45 }}
          className="glass-card p-5"
        >
          <h3 className="section-title mb-4">Order Status</h3>
          <ResponsiveContainer width="100%" height={180}>
            <PieChart>
              <Pie
                data={orderStatusData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={3}
                dataKey="value"
              >
                {orderStatusData.map((entry, index) => (
                  <Cell key={index} fill={entry.color} stroke="transparent" />
                ))}
              </Pie>
              <Tooltip contentStyle={customTooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-1.5 mt-2">
            {orderStatusData.map(item => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color }} />
                  <span className="text-xs text-slate-400">{item.name}</span>
                </div>
                <span className="text-xs font-semibold text-slate-200">{item.value.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Utilization bar chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2 glass-card p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title">Vehicle Utilization %</h3>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-sm bg-blue-500" />Weight
              </span>
              <span className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-sm bg-purple-500" />Volume
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={utilizationData} barSize={16}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(71,85,105,0.3)" />
              <XAxis dataKey="name" stroke="#475569" tick={{ fontSize: 11 }} />
              <YAxis stroke="#475569" tick={{ fontSize: 11 }} domain={[0, 100]} unit="%" />
              <Tooltip contentStyle={customTooltipStyle} formatter={(v: number) => [`${v}%`, '']} />
              <Bar dataKey="weight" name="Weight %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="volume" name="Volume %" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Quick stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="glass-card p-5 space-y-4"
        >
          <h3 className="section-title">Fleet Overview</h3>
          {[
            { label: 'Warehouses', value: d.totalWarehouses, icon: MapPin, color: 'text-indigo-400' },
            { label: 'Total Vehicles', value: d.totalVehicles, icon: Truck, color: 'text-blue-400' },
            { label: 'Active Now', value: d.activeVehicles, icon: Activity, color: 'text-emerald-400' },
            { label: 'Total Drivers', value: d.totalDrivers, icon: Package, color: 'text-purple-400' },
            { label: 'Opt. Runs', value: d.totalOptimizationRuns, icon: BarChart2, color: 'text-amber-400' },
          ].map((item, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b border-dark-700/30 last:border-0">
              <div className="flex items-center gap-2.5">
                <item.icon className={clsx('w-4 h-4', item.color)} />
                <span className="text-sm text-slate-400">{item.label}</span>
              </div>
              <span className={clsx('text-sm font-bold', item.color)}>{item.value}</span>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}

export default Dashboard
