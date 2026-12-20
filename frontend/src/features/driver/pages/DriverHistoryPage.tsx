import React from 'react'
import { Clock, MapPin, CheckCircle2, Package, ChevronRight } from 'lucide-react'
import { MOCK_STOPS } from '../driverData'

const DriverHistoryPage: React.FC = () => {
  const completedToday = MOCK_STOPS.filter(s => s.status === 'completed')

  const historyRuns = [
    { date: 'Today, Jun 21', vehicle: 'MH 12 AB 4567', stops: 4, completed: 4, distance: '38.2 km' },
    { date: 'Jun 20', vehicle: 'MH 12 AB 4567', stops: 10, completed: 10, distance: '94.7 km' },
    { date: 'Jun 19', vehicle: 'MH 04 CD 9123', stops: 7, completed: 7, distance: '61.5 km' },
    { date: 'Jun 18', vehicle: 'MH 04 CD 9123', stops: 12, completed: 11, distance: '108.3 km' },
    { date: 'Jun 17', vehicle: 'MH 12 AB 4567', stops: 9, completed: 9, distance: '77.0 km' },
  ]

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'This Week', value: '43', sub: 'deliveries', icon: Package, color: 'text-sky-400', bg: 'bg-sky-500/10 border-sky-500/20' },
          { label: 'Completion Rate', value: '97%', sub: 'on-time', icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20' },
          { label: 'Km Driven', value: '379', sub: 'this week', icon: MapPin, color: 'text-purple-400', bg: 'bg-purple-500/10 border-purple-500/20' },
          { label: 'Avg. Time/Stop', value: '18m', sub: 'per stop', icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
        ].map(stat => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className={`bg-dark-800/60 border rounded-2xl p-4 ${stat.bg}`}>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-slate-500 font-medium">{stat.label}</p>
                <Icon className={`w-4 h-4 ${stat.color}`} />
              </div>
              <p className={`text-2xl font-extrabold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{stat.sub}</p>
            </div>
          )
        })}
      </div>

      {/* History list */}
      <div className="bg-dark-800/60 backdrop-blur-md border border-dark-700/50 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-dark-700/50">
          <h3 className="text-sm font-bold text-slate-100">Delivery History</h3>
        </div>

        <div className="divide-y divide-dark-700/40">
          {historyRuns.map((run, i) => (
            <div
              key={i}
              className="flex items-center justify-between px-5 py-4 hover:bg-dark-700/30 transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 bg-dark-700 rounded-xl flex items-center justify-center flex-shrink-0 text-sky-400 font-bold text-xs border border-dark-600">
                  {i === 0 ? '🚚' : run.completed === run.stops ? '✅' : '⚠️'}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-200 truncate">{run.date}</p>
                  <p className="text-xs text-slate-500 truncate">{run.vehicle} · {run.distance}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 flex-shrink-0">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-bold text-slate-200">{run.completed}/{run.stops}</p>
                  <p className="text-xs text-slate-500">stops</p>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                  run.completed === run.stops
                    ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                    : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
                }`}>
                  {run.completed === run.stops ? 'Complete' : 'Partial'}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 transition-colors" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default DriverHistoryPage
