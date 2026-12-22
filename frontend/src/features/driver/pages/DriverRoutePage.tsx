import React, { useState, useEffect, lazy, Suspense } from 'react'
import { MOCK_RUN, MOCK_STOPS, DeliveryStop, CurrentRun } from '../driverData'
import CurrentRunCard from '../components/CurrentRunCard'
import NextStopCard from '../components/NextStopCard'
import RouteTimeline from '../components/RouteTimeline'
import ProofOfDeliveryModal from '../components/ProofOfDeliveryModal'
import DeliverySuccessToast from '../components/DeliverySuccessToast'
import { Map as MapIcon, AlertCircle, X, Loader2 } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import {
  BackendOrder,
  extractApiErrorMessage,
  isNetworkError,
  ordersApi,
  runsApi,
} from '../../../services/api'

// Lazy load map to avoid SSR issues
const DriverMap = lazy(() => import('../components/DriverMap'))

const DriverRoutePage: React.FC = () => {
  const { user, apiMode } = useAuth()
  const [stops, setStops] = useState<DeliveryStop[]>(MOCK_STOPS)
  const [run, setRun] = useState<CurrentRun>(MOCK_RUN)
  const [loading, setLoading] = useState(true)
  const [liveBacked, setLiveBacked] = useState(false)
  const [showPodModal, setShowPodModal] = useState(false)
  const [successToast, setSuccessToast] = useState<{ customerName: string; stopNumber: number } | null>(null)
  const [errorToast, setErrorToast] = useState<string | null>(null)
  const [mobileTab, setMobileTab] = useState<'dashboard' | 'map'>('dashboard')

  useEffect(() => {
    let mounted = true
    const loadDriverData = async () => {
      try {
        const [runsList, ordersList] = await Promise.all([
          runsApi.list(),
          ordersApi.list(),
        ])
        if (!mounted) return

        if (ordersList.length > 0) {
          const latestRun = runsList[0]
          const sequenceByOrderId = new Map<string, number>()
          const etaByOrderId = new Map<string, number>()
          latestRun?.orderedStops?.forEach(s => {
            sequenceByOrderId.set(s.orderId, s.sequence)
            etaByOrderId.set(s.orderId, s.etaMinutes)
          })

          const activeOrders = ordersList.filter(o => o.status !== 'CANCELLED')
          const sortedOrders = [...activeOrders].sort((a, b) => {
            const seqA = sequenceByOrderId.get(a.id) ?? 999
            const seqB = sequenceByOrderId.get(b.id) ?? 999
            if (seqA !== seqB) return seqA - seqB
            if (a.status === 'DELIVERED' && b.status !== 'DELIVERED') return -1
            if (a.status !== 'DELIVERED' && b.status === 'DELIVERED') return 1
            return 0
          })

          let assignedNext = false
          const mappedStops: DeliveryStop[] = sortedOrders.map((o: BackendOrder, idx: number) => {
            let status: DeliveryStop['status']
            if (o.status === 'DELIVERED') {
              status = 'completed'
            } else if (!assignedNext) {
              status = 'next'
              assignedNext = true
            } else {
              status = 'pending'
            }

            const etaMins = etaByOrderId.get(o.id)
            const etaText = etaMins != null ? `+${etaMins} mins (${o.dueBy})` : o.dueBy

            return {
              id: o.id,
              stopNumber: sequenceByOrderId.get(o.id) ?? idx + 1,
              customerName: o.customerName,
              address: o.address,
              city: o.trackingCode,
              weight: `${o.weight} kg`,
              volume: `${o.volume} m³`,
              status,
              eta: etaText,
              lat: o.latitude,
              lng: o.longitude,
              notes: `Value ₹${Math.round(o.value).toLocaleString()}`,
            }
          })

          const completed = mappedStops.filter(s => s.status === 'completed').length
          setStops(mappedStops)
          setRun({
            vehicleId: latestRun?.vehicleId ?? ordersList[0]?.assignedVehicleId ?? 'VH-001',
            vehiclePlate: latestRun?.vehicleId ?? ordersList[0]?.assignedVehicleId ?? 'MH-04-AB-1234',
            vehicleType: latestRun ? latestRun.algorithmUsed : 'Assigned Fleet',
            totalStops: mappedStops.length,
            completedStops: completed,
            shiftStart: '09:00 AM',
            shiftEnd: '06:00 PM',
            driverName: user?.name ?? 'Amit Singh',
          })
          setLiveBacked(true)
        }
      } catch {
        // Keep MOCK_RUN / MOCK_STOPS in Demo Mode
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadDriverData()
    return () => {
      mounted = false
    }
  }, [user?.name, apiMode])

  const nextStop = stops.find(s => s.status === 'next')

  // ─── Handlers ──────────────────────────────────────────────────────────────

  const handleOpenPod = () => setShowPodModal(true)

  const handleConfirmDelivery = async (otp: string, _hasPhoto: boolean) => {
    if (!nextStop) return

    if (liveBacked) {
      try {
        await ordersApi.updateStatus(nextStop.id, 'DELIVERED', otp)
      } catch (err) {
        if (!isNetworkError(err)) {
          const msg = extractApiErrorMessage(err, 'Invalid delivery OTP')
          setErrorToast(msg)
          setTimeout(() => setErrorToast(null), 4000)
          throw new Error(msg)
        }
      }
    }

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
          <MapIcon className="w-3.5 h-3.5" />
          Map View
        </button>
      </div>

      {/* ── Content ─────────────────────────────────────────────────────────── */}
      <div className="p-4 sm:p-6">
        {loading && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-dark-800/80 border border-dark-700 flex items-center gap-2.5 text-xs text-slate-300">
            <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
            Syncing assigned driver route & stops…
          </div>
        )}

        {errorToast && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[6000] flex items-center gap-2.5 bg-red-950 text-red-100 px-4 py-3 rounded-2xl border border-red-500/40 shadow-2xl">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span className="text-sm font-medium">{errorToast}</span>
            <button
              type="button"
              onClick={() => setErrorToast(null)}
              className="p-1 text-red-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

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
