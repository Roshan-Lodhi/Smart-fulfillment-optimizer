import React from 'react'
import { MapPin, Weight, Box, Navigation, AlertCircle } from 'lucide-react'
import { DeliveryStop } from '../driverData'

interface NextStopCardProps {
  stop: DeliveryStop
  onMarkDelivered: () => void
}

const NextStopCard: React.FC<NextStopCardProps> = ({ stop, onMarkDelivered }) => {
  const handleNavigate = () => {
    const query = encodeURIComponent(`${stop.address}, ${stop.city}`)
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank')
  }

  return (
    <div
      id="driver-next-stop-card"
      className="relative overflow-hidden rounded-2xl border border-sky-500/30 bg-gradient-to-br from-sky-950/80 via-dark-800/90 to-dark-800/80 backdrop-blur-md shadow-xl shadow-sky-900/20"
    >
      {/* Glow accent */}
      <div className="absolute top-0 right-0 w-48 h-48 bg-sky-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative p-5 space-y-4">
        {/* Badge */}
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sky-500/20 border border-sky-500/40 rounded-full text-sky-300 text-xs font-bold uppercase tracking-wider">
            <span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-pulse" />
            Next Stop #{stop.stopNumber}
          </span>
          <span className="text-sm font-semibold text-slate-300">ETA {stop.eta}</span>
        </div>

        {/* Customer & Address */}
        <div>
          <h3 className="text-xl font-extrabold text-white leading-tight">{stop.customerName}</h3>
          <div className="flex items-start gap-1.5 mt-1">
            <MapPin className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-slate-200 font-medium">{stop.address}</p>
              <p className="text-xs text-slate-400">{stop.city}</p>
            </div>
          </div>
        </div>

        {/* Weight / Volume chips */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-dark-900/60 border border-dark-700/60 rounded-xl text-xs font-semibold text-slate-300">
            <Weight className="w-3.5 h-3.5 text-sky-400" />
            {stop.weight}
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-dark-900/60 border border-dark-700/60 rounded-xl text-xs font-semibold text-slate-300">
            <Box className="w-3.5 h-3.5 text-cyan-400" />
            {stop.volume}
          </div>
        </div>

        {/* Notes */}
        {stop.notes && (
          <div className="flex items-start gap-2 px-3 py-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
            <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-amber-300 font-medium">{stop.notes}</p>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2.5 pt-1">
          {/* Navigate */}
          <button
            id="driver-start-navigation-btn"
            onClick={handleNavigate}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-dark-700/80 hover:bg-dark-600 border border-dark-600 text-slate-200 font-semibold rounded-xl text-sm transition-all duration-200 active:scale-95"
          >
            <Navigation className="w-4 h-4 text-sky-400" />
            Navigate
          </button>

          {/* Mark delivered */}
          <button
            id="driver-mark-delivered-btn"
            onClick={onMarkDelivered}
            className="flex-[2] flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-sky-600 to-cyan-600 hover:from-sky-500 hover:to-cyan-500 text-white font-bold rounded-xl text-sm transition-all duration-200 active:scale-95 shadow-lg shadow-sky-900/40"
          >
            <span className="text-base">✓</span>
            Mark as Delivered
          </button>
        </div>
      </div>
    </div>
  )
}

export default NextStopCard
