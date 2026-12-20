import React from 'react'
import { CheckCircle2, CircleDot, Clock } from 'lucide-react'
import { DeliveryStop } from '../driverData'
import clsx from 'clsx'

interface RouteTimelineProps {
  stops: DeliveryStop[]
}

const statusConfig = {
  completed: {
    icon: CheckCircle2,
    iconClass: 'text-emerald-400',
    dotClass: 'bg-emerald-500 border-emerald-400',
    lineClass: 'bg-emerald-500/50',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400',
    badgeLabel: 'Delivered',
    cardClass: 'bg-dark-800/40 opacity-80',
  },
  next: {
    icon: CircleDot,
    iconClass: 'text-sky-400 animate-pulse',
    dotClass: 'bg-sky-500 border-sky-400 ring-4 ring-sky-500/20',
    lineClass: 'bg-dark-600',
    badgeClass: 'bg-sky-500/20 border-sky-500/50 text-sky-300',
    badgeLabel: 'Up Next',
    cardClass: 'bg-dark-800/80 border-sky-500/30 shadow-lg shadow-sky-900/20',
  },
  pending: {
    icon: Clock,
    iconClass: 'text-slate-500',
    dotClass: 'bg-dark-600 border-dark-500',
    lineClass: 'bg-dark-600',
    badgeClass: 'bg-dark-700/80 border-dark-600 text-slate-400',
    badgeLabel: 'Pending',
    cardClass: 'bg-dark-800/30',
  },
}

const RouteTimeline: React.FC<RouteTimelineProps> = ({ stops }) => {
  return (
    <div
      id="driver-route-timeline"
      className="bg-dark-800/60 backdrop-blur-md border border-dark-700/50 rounded-2xl p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-slate-100">Route Timeline</h3>
        <span className="text-xs text-slate-500 font-medium">{stops.length} stops</span>
      </div>

      <div className="space-y-0 overflow-y-auto max-h-[520px] pr-1 custom-scrollbar">
        {stops.map((stop, idx) => {
          const cfg = statusConfig[stop.status]
          const Icon = cfg.icon
          const isLast = idx === stops.length - 1

          return (
            <div key={stop.id} className="flex gap-3">
              {/* Timeline spine */}
              <div className="flex flex-col items-center flex-shrink-0">
                <div
                  className={clsx(
                    'w-4 h-4 rounded-full border-2 flex-shrink-0 transition-all duration-300 mt-3',
                    cfg.dotClass
                  )}
                />
                {!isLast && (
                  <div className={clsx('w-0.5 flex-1 min-h-[20px] rounded-full mt-1', cfg.lineClass)} />
                )}
              </div>

              {/* Card */}
              <div
                className={clsx(
                  'flex-1 rounded-xl border border-dark-700/50 p-3 mb-2 transition-all duration-200',
                  cfg.cardClass
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-bold text-slate-500">#{stop.stopNumber}</span>
                      <h4 className="text-sm font-semibold text-slate-100 truncate">{stop.customerName}</h4>
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{stop.address}</p>
                    <p className="text-[10px] text-slate-500 truncate">{stop.city}</p>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    <span className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border', cfg.badgeClass)}>
                      <Icon className={clsx('w-2.5 h-2.5', cfg.iconClass)} />
                      {cfg.badgeLabel}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium">{stop.eta}</span>
                  </div>
                </div>

                {/* Weight/volume for non-completed */}
                {stop.status !== 'completed' && (
                  <div className="flex gap-2 mt-2">
                    <span className="text-[10px] px-2 py-0.5 bg-dark-900/60 rounded-lg text-slate-400 font-medium">{stop.weight}</span>
                    <span className="text-[10px] px-2 py-0.5 bg-dark-900/60 rounded-lg text-slate-400 font-medium">{stop.volume}</span>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default RouteTimeline
