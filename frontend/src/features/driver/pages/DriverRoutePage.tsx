import React, { useState, lazy, Suspense } from 'react'
import { MOCK_RUN, MOCK_STOPS, DeliveryStop } from '../driverData'
import CurrentRunCard from '../components/CurrentRunCard'
import NextStopCard from '../components/NextStopCard'
import RouteTimeline from '../components/RouteTimeline'
import ProofOfDeliveryModal from '../components/ProofOfDeliveryModal'
import DeliverySuccessToast from '../components/DeliverySuccessToast'
import { Map } from 'lucide-react'

// Lazy load map to avoid SSR issues
const DriverMap = lazy(() => import('../components/DriverMap'))

const DriverRoutePage: React.FC = () => {
  const [stops, setStops] = useState<DeliveryStop[]>(MOCK_STOPS)
  const [run, setRun] = useState(MOCK_RUN)
  const [showPodModal, setShowPodModal] = useState(false)
  const [successToast, setSuccessToast] = useState<{ customerName: string; stopNumber: number } | null>(null)
  const [mobileTab, setMobileTab] = useState<'dashboard' | 'map'>('dashboard')

  const nextStop = stops.find(s => s.status === 'next')

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const handleOpenPod = () => setShowPodModal(true)

  const handleConfirmDelivery = (_otp: string, _hasPhoto: boolean) => {
    if (!nextStop) return

    setStops(prev => {
      const updated = [...prev]
      const nextIdx = updated.findIndex(s => s.status === 'next')
      if (nextIdx === -1) return prev

      // Mark current as delivered
      updated[nextIdx] = { ...updated[nextIdx], status: 'completed' }

      // Promote the first pending stop to 'next'
      const pendingIdx = updated.findIndex(s => s.status === 'pending')
      if (pendingIdx !== -1) {
        updated[pendingIdx] = { ...updated[pendingIdx], status: 'next' }
      }

      return updated
    })

    setRun(prev => ({ ...prev, completedStops: prev.completedStops + 1 }))

    setShowPodModal(false)
    setSuccessToast({ customerName: nextStop.customerName, stopNumber: nextStop.stopNumber })
  }

  const completedCount = stops.filter(s => s.status === 'completed').length
  const allDone = completedCount === run.totalStops

  return (
    <div className="min-h-full">
      {/* ── Mobile tab switcher ─────────────────────────────────────────────── */}
      <div className="flex lg:hidden items-center gap-1 mx-4 mt-4 p-1 bg-dark-800/80 border border-dark-700/60 rounded-2xl">
        <button
          id="mobile-tab-dashboard"
          onClick={() => setMobileTab('dashboard')}
          className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
            mobileTab === 'dashboard'
              ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Dashboard
        </button>
        <button
          id="mobile-tab-map"
          onClick={() => setMobileTab('map')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 ${
            mobileTab === 'map'
              ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/20'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Map className="w-3.5 h-3.5" />
          Map View
        </button>
      </div>

      {/* ── Content ─────────────────────────────────────────────────────────── */}
      <div className="p-4 sm:p-6">

        {/* All-done banner */}
        {allDone && (
          <div className="mb-5 px-5 py-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl flex items-center gap-3">
            <div className="text-2xl">🎉</div>
            <div>
              <p className="text-sm font-bold text-emerald-400">All stops completed!</p>
              <p className="text-xs text-slate-400">Great job — your shift is complete. Return to warehouse.</p>
            </div>
          </div>
        )}

        {/* Mobile map tab */}
        {mobileTab === 'map' && (
          <div className="lg:hidden h-[calc(100vh-220px)] min-h-[360px]">
            <Suspense fallback={<MapSkeleton />}>
              <DriverMap stops={stops} />
            </Suspense>
          </div>
        )}

        {/* Mobile dashboard / desktop grid */}
        {(mobileTab === 'dashboard' || true) && (
          <div className={`lg:grid lg:grid-cols-3 lg:gap-5 space-y-5 lg:space-y-0 ${mobileTab === 'map' ? 'hidden lg:grid' : ''}`}>

            {/* ── Left Column ── */}
            <div className="space-y-4">
              <CurrentRunCard run={run} />

              {nextStop && !allDone && (
                <NextStopCard stop={nextStop} onMarkDelivered={handleOpenPod} />
              )}

              {allDone && (
                <div className="bg-dark-800/60 border border-emerald-500/20 rounded-2xl p-6 text-center">
                  <div className="text-4xl mb-2">✅</div>
                  <p className="text-base font-bold text-emerald-400">Shift Complete!</p>
                  <p className="text-sm text-slate-400 mt-1">All {run.totalStops} deliveries made.</p>
                </div>
              )}
            </div>

            {/* ── Middle Column ── */}
            <div>
              <RouteTimeline stops={stops} />
            </div>

            {/* ── Right Column — Map (desktop only) ── */}
            <div className="hidden lg:block h-full min-h-[600px]">
              <div className="bg-dark-800/60 backdrop-blur-md border border-dark-700/50 rounded-2xl p-4 h-full flex flex-col">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-100">Live Map</h3>
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                    Live
                  </span>
                </div>
                <div className="flex-1 min-h-[500px]">
                  <Suspense fallback={<MapSkeleton />}>
                    <DriverMap stops={stops} />
                  </Suspense>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* ── Proof of Delivery Modal ───────────────────────────────────────────── */}
      {showPodModal && nextStop && (
        <ProofOfDeliveryModal
          stop={nextStop}
          onClose={() => setShowPodModal(false)}
          onConfirm={handleConfirmDelivery}
        />
      )}

      {/* ── Success Toast ─────────────────────────────────────────────────────── */}
      {successToast && (
        <DeliverySuccessToast
          customerName={successToast.customerName}
          stopNumber={successToast.stopNumber}
          onClose={() => setSuccessToast(null)}
        />
      )}
    </div>
  )
}

const MapSkeleton: React.FC = () => (
  <div className="w-full h-full min-h-[300px] bg-dark-900/60 rounded-2xl border border-dark-700/50 animate-pulse flex items-center justify-center">
    <div className="text-center">
      <div className="w-10 h-10 border-2 border-sky-500/30 border-t-sky-500 rounded-full animate-spin mx-auto mb-2" />
      <p className="text-xs text-slate-500">Loading map…</p>
    </div>
  </div>
)

export default DriverRoutePage
