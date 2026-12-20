import React from 'react'
import { Truck, Clock, MapPin, CheckCircle2, Package } from 'lucide-react'
import { CurrentRun } from '../driverData'

interface CurrentRunCardProps {
  run: CurrentRun
}

const CurrentRunCard: React.FC<CurrentRunCardProps> = ({ run }) => {
  const progress = Math.round((run.completedStops / run.totalStops) * 100)

  return (
    <div
      id="driver-current-run-card"
      className="bg-dark-800/60 backdrop-blur-md border border-dark-700/50 rounded-2xl p-5 space-y-4"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-sky-600/20 border border-sky-500/30 rounded-xl flex items-center justify-center">
            <Truck className="w-4.5 h-4.5 text-sky-400" style={{ width: '18px', height: '18px' }} />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Current Run</p>
            <h3 className="text-sm font-bold text-slate-100">{run.vehiclePlate}</h3>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sky-500/15 border border-sky-500/30 rounded-full text-sky-400 text-xs font-semibold">
          <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-pulse" />
          Active
        </span>
      </div>

      {/* Vehicle info */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="bg-dark-900/60 border border-dark-700/50 rounded-xl p-3">
          <p className="text-slate-500 mb-0.5">Vehicle</p>
          <p className="text-slate-200 font-semibold truncate">{run.vehicleId}</p>
          <p className="text-slate-400 text-[10px] mt-0.5 truncate">{run.vehicleType}</p>
        </div>
        <div className="bg-dark-900/60 border border-dark-700/50 rounded-xl p-3">
          <div className="flex items-center gap-1 text-slate-500 mb-0.5">
            <Clock className="w-3 h-3" />
            <span>Shift</span>
          </div>
          <p className="text-slate-200 font-semibold">{run.shiftStart}</p>
          <p className="text-slate-400 text-[10px] mt-0.5">ends {run.shiftEnd}</p>
        </div>
      </div>

      {/* Progress */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span className="text-sm font-semibold text-slate-200">
              {run.completedStops}/{run.totalStops} Delivered
            </span>
          </div>
          <span className="text-sm font-bold text-sky-400">{progress}%</span>
        </div>

        {/* Progress bar */}
        <div className="h-2.5 bg-dark-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-cyan-400 rounded-full transition-all duration-700 relative"
            style={{ width: `${progress}%` }}
          >
            <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full" />
          </div>
        </div>

        {/* Stop count chips */}
        <div className="flex gap-1.5 mt-3 flex-wrap">
          {Array.from({ length: run.totalStops }).map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 min-w-[16px] rounded-full transition-all duration-300 ${
                i < run.completedStops
                  ? 'bg-emerald-400'
                  : i === run.completedStops
                  ? 'bg-sky-400 animate-pulse'
                  : 'bg-dark-600'
              }`}
              title={`Stop ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className="flex items-center justify-between pt-1 border-t border-dark-700/50">
        <div className="flex items-center gap-1.5 text-slate-400 text-xs">
          <Package className="w-3.5 h-3.5" />
          <span>{run.totalStops - run.completedStops} stops remaining</span>
        </div>
        <div className="flex items-center gap-1.5 text-slate-400 text-xs">
          <MapPin className="w-3.5 h-3.5" />
          <span>Est. done 03:30 PM</span>
        </div>
      </div>
    </div>
  )
}

export default CurrentRunCard
