import React from 'react'
import {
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
  ShieldCheck,
  Route,
  Clock,
  FileSpreadsheet,
  FileText,
  Cpu,
} from 'lucide-react'
import { SOLVER_PERFORMANCE_BREAKDOWN } from '../adminData'

interface AnalyticsTabProps {
  onShowToast: (title: string, description: string, variant?: 'success' | 'info' | 'warning') => void
}

const DarkAnalyticsTooltip = ({ active, payload, label }: any) => {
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

const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ onShowToast }) => {
  const engineMetrics = [
    {
      label: 'Total Penalties Saved',
      value: '₹12.84L',
      sub: 'SLA & late-window breaches avoided',
      trend: '-34% SLA violations',
      icon: ShieldCheck,
      gradient: 'from-emerald-500 to-teal-600',
    },
    {
      label: 'Total Distance Reduced',
      value: '48,920 km',
      sub: 'Saved vs. unoptimized baseline routes',
      trend: '~6,410 L fuel conserved',
      icon: Route,
      gradient: 'from-violet-500 to-indigo-600',
    },
    {
      label: 'On-Time Delivery Rate',
      value: '96.4%',
      sub: 'Across 42,810 completed drops',
      trend: '+2.8% over Q1 SLA',
      icon: Clock,
      gradient: 'from-sky-500 to-blue-600',
    },
  ]

  const handleExportCsv = () => {
    onShowToast(
      'Exporting Analytics CSV…',
      'SFO_Optimization_Metrics_2024.csv has been compiled for download.',
      'success'
    )
  }

  const handleDownloadPdf = () => {
    onShowToast(
      'Generating Executive PDF…',
      'SFO_Executive_Performance_Report.pdf is ready.',
      'info'
    )
  }

  return (
    <div className="space-y-6">
      {/* Header + Export Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">Analytics & Reports</h2>
          <p className="text-sm text-slate-300 mt-0.5">
            Optimization engine performance, SLA protection, and executive exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            id="export-csv-btn"
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold border border-slate-700 transition-all active:scale-95"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            Export CSV
          </button>

          <button
            id="download-pdf-btn"
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-violet-600/25 transition-all active:scale-95"
          >
            <FileText className="w-4 h-4" />
            Download Executive PDF
          </button>
        </div>
      </div>

      {/* 3 Performance Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {engineMetrics.map(({ label, value, sub, trend, icon: Icon, gradient }) => (
          <div
            key={label}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg"
          >
            <div className="flex items-center justify-between gap-3">
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}
              >
                <Icon className="w-6 h-6 text-white" />
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {trend}
              </span>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                {label}
              </p>
              <p className="text-3xl font-bold text-white mt-1.5">{value}</p>
              <p className="text-xs text-slate-400 mt-1">{sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Solver Comparison Chart & Hub Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-xl bg-violet-500/20 flex items-center justify-center text-violet-300">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                Solver Dispatch Volume by Hub
              </h3>
              <p className="text-xs text-slate-300">
                Held-Karp Exact TSP DP (≤ 15 drops) vs. Nearest Neighbor Heuristic runs
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={SOLVER_PERFORMANCE_BREAKDOWN}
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
                  stroke="#94a3b8"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: '#334155' }}
                />
                <Tooltip content={<DarkAnalyticsTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px', color: '#e2e8f0' }} />
                <Bar
                  dataKey="heldKarpRuns"
                  name="Held-Karp DP Runs"
                  fill="#8b5cf6"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="heuristicRuns"
                  name="Nearest Neighbor Runs"
                  fill="#38bdf8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg">
          <h3 className="text-base font-bold text-white mb-1">Hub Efficiency Leaderboard</h3>
          <p className="text-xs text-slate-300 mb-4">
            Average savings & on-time delivery score per hub
          </p>

          <div className="space-y-3">
            {SOLVER_PERFORMANCE_BREAKDOWN.map(item => (
              <div
                key={item.hub}
                className="p-3.5 rounded-xl bg-slate-800/70 border border-slate-700/70 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{item.hub}</p>
                  <p className="text-xs text-slate-400">
                    {item.heldKarpRuns + item.heuristicRuns} optimized routes
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-emerald-300">{item.onTimePct}% OTD</p>
                  <p className="text-xs text-violet-300 font-medium">
                    -{item.avgSavingsPct}% distance
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default AnalyticsTab
