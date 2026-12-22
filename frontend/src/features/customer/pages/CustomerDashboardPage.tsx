import React, { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Polyline, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import {
  Package, Clock, Weight, Box, CheckCircle2, Circle, Truck,
  Phone, Star, FileText, Download, ChevronRight, ChevronUp,
  Navigation, MapPin, User, ShieldCheck, XCircle, X, Search, Loader2,
} from 'lucide-react'
import {
  MOCK_ACTIVE_ORDER,
  MOCK_DRIVER,
  MOCK_PAST_ORDERS,
  STAGE_ORDER,
  getStageIndex,
  type ActiveOrder,
  type OrderStatus,
  type PastOrder,
} from '../customerData'
import {
  BackendOrder,
  extractApiErrorMessage,
  isNetworkError,
  ordersApi,
} from '../../../services/api'
import 'leaflet/dist/leaflet.css'

// ─── Fix Leaflet default icon issue ──────────────────────────────────────────

delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

// ─── Custom Map Icons ─────────────────────────────────────────────────────────

const homeIcon = L.divIcon({
  className: '',
  html: `
    <div style="
      width: 40px; height: 40px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 3px solid white;
      box-shadow: 0 4px 16px rgba(99,102,241,0.5);
      display: flex; align-items: center; justify-content: center;
    ">
      <div style="transform: rotate(45deg); color: white; font-size: 16px;">🏠</div>
    </div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
})

const truckIcon = L.divIcon({
  className: '',
  html: `
    <div style="
      width: 44px; height: 44px;
      background: linear-gradient(135deg, #f59e0b, #ef4444);
      border-radius: 50%;
      border: 3px solid white;
      box-shadow: 0 4px 16px rgba(245,158,11,0.5);
      display: flex; align-items: center; justify-content: center;
      font-size: 20px;
      animation: pulse 2s infinite;
    ">🚚</div>`,
  iconSize: [44, 44],
  iconAnchor: [22, 22],
})

// ─── Map Recenter Helper ──────────────────────────────────────────────────────

const MapRecenter: React.FC<{ lat: number; lng: number }> = ({ lat, lng }) => {
  const map = useMap()
  useEffect(() => { map.setView([lat, lng], 13) }, [lat, lng, map])
  return null
}

// ─── Invoice Toast ────────────────────────────────────────────────────────────

interface InvoiceToastProps {
  orderId: string
  onClose: () => void
}

const InvoiceToast: React.FC<InvoiceToastProps> = ({ orderId, onClose }) => {
  useEffect(() => {
    const t = setTimeout(onClose, 3500)
    return () => clearTimeout(t)
  }, [onClose])

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[6000] animate-fade-in">
      <div className="flex items-center gap-3 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-2xl shadow-black/30 border border-white/10 min-w-[300px]">
        <div className="w-8 h-8 bg-indigo-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
          <FileText className="w-4 h-4 text-indigo-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold">Preparing Invoice…</p>
          <p className="text-xs text-white/60 mt-0.5 truncate">
            Downloading Invoice for Order {orderId.replace('SFO-2024-TRK-', '#')}
          </p>
        </div>
        <button onClick={onClose} className="text-white/40 hover:text-white transition-colors flex-shrink-0">
          <X className="w-4 h-4" />
        </button>
      </div>
      {/* Progress bar */}
      <div className="mt-1.5 h-0.5 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-gradient-to-r from-indigo-400 to-violet-400 rounded-full animate-[width_3.5s_linear]" style={{ width: '100%', animation: 'none', transition: 'width 3.5s linear' }} />
      </div>
    </div>
  )
}

// ─── Order Status Timeline ────────────────────────────────────────────────────

const StatusTimeline: React.FC<{ currentStatus: OrderStatus }> = ({ currentStatus }) => {
  const currentIdx = getStageIndex(currentStatus)

  return (
    <div className="w-full mt-6">
      {/* Desktop horizontal timeline */}
      <div className="hidden sm:flex items-start relative">
        <div className="absolute top-5 left-0 right-0 h-0.5 bg-slate-200 z-0" />
        <div
          className="absolute top-5 left-0 h-0.5 bg-gradient-to-r from-indigo-500 to-violet-500 z-0 transition-all duration-700"
          style={{ width: `${(currentIdx / (STAGE_ORDER.length - 1)) * 100}%` }}
        />

        {MOCK_ACTIVE_ORDER.stages.map((stage, i) => {
          const isCompleted = i < currentIdx
          const isActive = i === currentIdx

          return (
            <div key={stage.id} className="flex-1 flex flex-col items-center relative z-10">
              <div className={`
                w-10 h-10 rounded-full flex items-center justify-center border-2 shadow-md transition-all duration-500
                ${isCompleted
                  ? 'bg-indigo-500 border-indigo-500 shadow-indigo-200'
                  : isActive
                  ? 'bg-white border-indigo-500 shadow-indigo-200 ring-4 ring-indigo-100'
                  : 'bg-white border-slate-200'}
              `}>
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-white" />
                ) : isActive ? (
                  <div className="w-3 h-3 rounded-full bg-indigo-500 animate-pulse" />
                ) : (
                  <Circle className="w-4 h-4 text-slate-300" />
                )}
              </div>

              <div className="mt-3 text-center px-1">
                <p className={`text-xs font-semibold leading-tight ${
                  isCompleted || isActive ? 'text-slate-800' : 'text-slate-400'
                }`}>
                  {stage.label}
                </p>
                {stage.timestamp && (
                  <p className="text-xs text-slate-400 mt-0.5">{stage.timestamp}</p>
                )}
                {isActive && !stage.timestamp && (
                  <p className="text-xs text-indigo-500 font-medium mt-0.5">In Progress</p>
                )}
              </div>

              {isActive && (
                <div className="mt-2 px-2 py-0.5 bg-indigo-50 border border-indigo-200 rounded-full">
                  <span className="text-xs font-bold text-indigo-600">CURRENT</span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Mobile vertical timeline */}
      <div className="sm:hidden space-y-0">
        {MOCK_ACTIVE_ORDER.stages.map((stage, i) => {
          const isCompleted = i < currentIdx
          const isActive = i === currentIdx
          const isLast = i === MOCK_ACTIVE_ORDER.stages.length - 1

          return (
            <div key={stage.id} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`
                  w-8 h-8 rounded-full flex items-center justify-center border-2 flex-shrink-0
                  ${isCompleted ? 'bg-indigo-500 border-indigo-500' : isActive ? 'bg-white border-indigo-500 ring-3 ring-indigo-100' : 'bg-white border-slate-200'}
                `}>
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  ) : isActive ? (
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                  ) : (
                    <Circle className="w-3 h-3 text-slate-300" />
                  )}
                </div>
                {!isLast && (
                  <div className={`w-0.5 h-10 mt-1 ${isCompleted ? 'bg-indigo-400' : 'bg-slate-200'}`} />
                )}
              </div>
              <div className="pb-8">
                <p className={`text-sm font-semibold ${isCompleted || isActive ? 'text-slate-800' : 'text-slate-400'}`}>
                  {stage.label}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {stage.timestamp ?? (isActive ? 'In Progress…' : 'Pending')}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Active Order Card ────────────────────────────────────────────────────────

const ActiveOrderCard: React.FC<{ order: ActiveOrder }> = ({ order }) => {
  const statusLabelMap: Record<OrderStatus, string> = {
    placed: 'Order Placed',
    processing: 'Processing at Warehouse',
    out_for_delivery: 'Out for Delivery',
    delivered: 'Delivered',
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/60 border border-slate-100 overflow-hidden">
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <Package className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-white/70 text-xs font-medium uppercase tracking-wider">Active Shipment</p>
            <p className="text-white font-bold text-base font-mono tracking-wide">{order.trackingId}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-white/20 self-start sm:self-auto">
          <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-white font-semibold text-sm">{statusLabelMap[order.currentStatus]}</span>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-indigo-50 rounded-xl p-4 border border-indigo-100">
            <div className="flex items-center gap-2 mb-1.5">
              <Clock className="w-4 h-4 text-indigo-500" />
              <span className="text-xs font-semibold text-indigo-500 uppercase tracking-wider">ETA</span>
            </div>
            <p className="text-xl font-bold text-slate-800">{order.eta}</p>
            <p className="text-xs text-slate-500 mt-0.5">{order.etaDate}</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
            <div className="flex items-center gap-2 mb-1.5">
              <Weight className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Weight</span>
            </div>
            <p className="text-xl font-bold text-slate-800">{order.packageWeight}</p>
            <p className="text-xs text-slate-500 mt-0.5">Package mass</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 col-span-2 sm:col-span-1">
            <div className="flex items-center gap-2 mb-1.5">
              <Box className="w-4 h-4 text-slate-500" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Volume</span>
            </div>
            <p className="text-xl font-bold text-slate-800">{order.packageVolume}</p>
            <p className="text-xs text-slate-500 mt-0.5 truncate">{order.packageDescription}</p>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">
            Delivery Progress
          </h3>
          <StatusTimeline currentStatus={order.currentStatus} />
        </div>
      </div>
    </div>
  )
}

// ─── Driver Info Card ─────────────────────────────────────────────────────────

const DriverInfoCard: React.FC = () => {
  const driver = MOCK_DRIVER
  const [calling, setCalling] = useState(false)

  const handleCallDriver = () => {
    setCalling(true)
    setTimeout(() => setCalling(false), 2500)
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/60 border border-slate-100 p-6 h-full flex flex-col">
      <div className="flex items-center gap-2 mb-5">
        <Truck className="w-5 h-5 text-indigo-500" />
        <h2 className="text-base font-bold text-slate-800">Assigned Driver</h2>
      </div>

      <div className="flex items-center gap-4 mb-5">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-amber-200 flex-shrink-0">
          {driver.avatar}
        </div>
        <div>
          <p className="text-lg font-bold text-slate-800">{driver.name}</p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span className="text-sm font-semibold text-slate-700">{driver.rating}</span>
            <span className="text-xs text-slate-400">· {driver.completedDeliveries.toLocaleString()} deliveries</span>
          </div>
          <div className="flex items-center gap-1.5 mt-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-xs text-emerald-600 font-medium">Verified Driver</span>
          </div>
        </div>
      </div>

      <div className="space-y-3 flex-1">
        <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Truck className="w-4 h-4 text-blue-500" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Vehicle Number</p>
            <p className="text-sm font-bold text-slate-700 font-mono">{driver.vehicleNumber}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Box className="w-4 h-4 text-purple-500" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Vehicle Type</p>
            <p className="text-sm font-bold text-slate-700">{driver.vehicleType}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100">
          <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Phone className="w-4 h-4 text-green-500" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-medium">Contact</p>
            <p className="text-sm font-bold text-slate-700 font-mono">{driver.maskedPhone}</p>
          </div>
        </div>
      </div>

      {/* Call button with connecting state */}
      <button
        id="call-driver-btn"
        onClick={handleCallDriver}
        disabled={calling}
        className={`mt-5 w-full flex items-center justify-center gap-2.5 py-3 rounded-xl font-semibold text-sm shadow-lg transition-all duration-300 active:scale-95 ${
          calling
            ? 'bg-emerald-500 shadow-emerald-200 text-white cursor-wait'
            : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-200'
        }`}
      >
        <Phone className={`w-4 h-4 ${calling ? 'animate-bounce' : ''}`} />
        {calling ? 'Connecting…' : 'Call Driver'}
      </button>
    </div>
  )
}

// ─── Live Map Card ────────────────────────────────────────────────────────────

const LiveMapCard: React.FC = () => {
  const order = MOCK_ACTIVE_ORDER
  const center: [number, number] = [
    (order.customerLat + order.truckLat) / 2,
    (order.customerLng + order.truckLng) / 2,
  ]
  const polylinePositions: [number, number][] = [
    [order.truckLat, order.truckLng],
    [order.customerLat, order.customerLng],
  ]

  return (
    <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/60 border border-slate-100 overflow-hidden h-full flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Navigation className="w-5 h-5 text-indigo-500" />
          <h2 className="text-base font-bold text-slate-800">Live Tracking Map</h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
          <span className="text-xs font-medium text-emerald-600">Live</span>
        </div>
      </div>

      <div className="flex-1 min-h-[300px] sm:min-h-[350px] relative z-0">
        <MapContainer
          center={center}
          zoom={13}
          style={{ height: '100%', width: '100%', minHeight: '300px' }}
          zoomControl={true}
          scrollWheelZoom={false}
        >
          <MapRecenter lat={center[0]} lng={center[1]} />
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          />
          <Marker position={[order.customerLat, order.customerLng]} icon={homeIcon}>
            <Popup>
              <div className="font-semibold text-slate-800">📍 Your Location</div>
              <div className="text-xs text-slate-500 mt-0.5">Delivery destination</div>
            </Popup>
          </Marker>
          <Marker position={[order.truckLat, order.truckLng]} icon={truckIcon}>
            <Popup>
              <div className="font-semibold text-slate-800">🚚 Delivery Truck</div>
              <div className="text-xs text-slate-500 mt-0.5">Driver: {MOCK_DRIVER.name}</div>
            </Popup>
          </Marker>
          <Polyline
            positions={polylinePositions}
            pathOptions={{
              color: '#6366f1',
              weight: 4,
              opacity: 0.8,
              dashArray: '12 6',
            }}
          />
        </MapContainer>
      </div>

      <div className="flex items-center gap-5 px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-base">🏠</span>
          <span className="text-xs text-slate-500 font-medium">Your Home</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-base">🚚</span>
          <span className="text-xs text-slate-500 font-medium">Truck Location</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-0.5 bg-indigo-400 border-dashed border-t-2 border-indigo-400" />
          <span className="text-xs text-slate-500 font-medium">Route</span>
        </div>
      </div>
    </div>
  )
}

// ─── Driver + Map Split Section ───────────────────────────────────────────────

const TrackingMapSection: React.FC = () => (
  <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
    <div className="lg:col-span-2">
      <DriverInfoCard />
    </div>
    <div className="lg:col-span-3">
      <LiveMapCard />
    </div>
  </div>
)

// ─── Order History Table ──────────────────────────────────────────────────────

const StatusBadge: React.FC<{ status: PastOrder['status'] }> = ({ status }) => {
  if (status === 'Delivered') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" />
        Delivered
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600 border border-red-200">
      <XCircle className="w-3 h-3" />
      Cancelled
    </span>
  )
}

const OrderHistorySection: React.FC<{ orders: PastOrder[] }> = ({ orders }) => {
  // Show only first 2 by default; "View All" expands to all
  const DEFAULT_VISIBLE = 2
  const [showAll, setShowAll] = useState(false)
  const [toastOrderId, setToastOrderId] = useState<string | null>(null)

  const visibleOrders: PastOrder[] = showAll
    ? orders
    : orders.slice(0, DEFAULT_VISIBLE)

  const handleDownloadInvoice = useCallback((orderId: string) => {
    setToastOrderId(orderId)
  }, [])

  const handleToastClose = useCallback(() => {
    setToastOrderId(null)
  }, [])

  // Invoice button shared between desktop and mobile
  const InvoiceButton: React.FC<{ order: PastOrder }> = ({ order }) => (
    <button
      id={`download-invoice-${order.id}`}
      onClick={() => handleDownloadInvoice(order.orderId)}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-all duration-150 active:scale-95"
      title={`Download invoice for ${order.orderId}`}
    >
      <FileText className="w-3.5 h-3.5" />
      <Download className="w-3 h-3" />
      Invoice
    </button>
  )

  return (
    <>
      {/* Invoice Toast */}
      {toastOrderId && (
        <InvoiceToast orderId={toastOrderId} onClose={handleToastClose} />
      )}

      <div className="bg-white rounded-2xl shadow-lg shadow-slate-200/60 border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-indigo-50 rounded-xl flex items-center justify-center">
              <Package className="w-5 h-5 text-indigo-500" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800">Order History</h2>
              <p className="text-xs text-slate-400">
                {Math.min(showAll ? orders.length : DEFAULT_VISIBLE, orders.length)} of {orders.length} orders shown
              </p>
            </div>
          </div>

          {/* View All / Show Less toggle */}
          <button
            id="view-all-orders-btn"
            onClick={() => setShowAll(prev => !prev)}
            className="flex items-center gap-1.5 text-sm text-indigo-600 font-semibold hover:text-indigo-700 transition-colors px-3 py-1.5 rounded-lg hover:bg-indigo-50"
          >
            {showAll ? (
              <>Show Less <ChevronUp className="w-4 h-4" /></>
            ) : (
              <>View All <ChevronRight className="w-4 h-4" /></>
            )}
          </button>
        </div>

        {/* Desktop Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="text-left px-6 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Order ID</th>
                <th className="text-left px-4 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                <th className="text-left px-4 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Description</th>
                <th className="text-left px-4 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="text-left px-4 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-right px-6 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {visibleOrders.map((order, idx) => (
                <tr
                  key={order.id}
                  className="hover:bg-indigo-50/40 transition-colors duration-150"
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg">
                      {order.orderId.replace('SFO-2024-TRK-', '#')}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-slate-600 text-sm whitespace-nowrap">{order.date}</td>
                  <td className="px-4 py-4">
                    <p className="text-slate-700 font-medium text-sm">{order.description}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{order.weight}</p>
                  </td>
                  <td className="px-4 py-4 font-semibold text-slate-800">{order.amount}</td>
                  <td className="px-4 py-4">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <InvoiceButton order={order} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Card List */}
        <div className="sm:hidden divide-y divide-slate-100">
          {visibleOrders.map(order => (
            <div key={order.id} className="p-4 hover:bg-slate-50 transition-colors">
              <div className="flex items-start justify-between mb-2">
                <span className="font-mono text-xs font-semibold text-slate-700 bg-slate-100 px-2 py-1 rounded-lg">
                  {order.orderId.replace('SFO-2024-TRK-', '#')}
                </span>
                <StatusBadge status={order.status} />
              </div>
              <p className="text-sm font-medium text-slate-700">{order.description}</p>
              <div className="flex items-center justify-between mt-2">
                <div>
                  <p className="text-xs text-slate-400">{order.date} · {order.weight}</p>
                  <p className="text-sm font-bold text-slate-800 mt-0.5">{order.amount}</p>
                </div>
                <InvoiceButton order={order} />
              </div>
            </div>
          ))}
        </div>

        {/* Show more/less footer */}
        <div
          className={`flex items-center justify-center px-6 py-4 border-t border-slate-100 bg-slate-50/50 transition-all duration-200 ${
            orders.length <= DEFAULT_VISIBLE ? 'hidden' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => setShowAll(prev => !prev)}
            className="flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
          >
            {showAll ? (
              <><ChevronUp className="w-4 h-4" /> Show less orders</>
            ) : (
              <><ChevronRight className="w-4 h-4" /> View all {orders.length} orders</>
            )}
          </button>
        </div>
      </div>
    </>
  )
}

// ─── Section Header ───────────────────────────────────────────────────────────

const SectionHeader: React.FC<{ icon: React.ReactNode; title: string; subtitle?: string }> = ({
  icon, title, subtitle,
}) => (
  <div className="flex items-center gap-3 mb-4">
    <div className="w-10 h-10 bg-indigo-500/20 rounded-xl flex items-center justify-center text-indigo-300 flex-shrink-0">
      {icon}
    </div>
    <div>
      <h2 className="text-xl font-bold text-white">{title}</h2>
      {subtitle && <p className="text-xs text-slate-300 mt-0.5">{subtitle}</p>}
    </div>
  </div>
)

// ─── Backend Order Mappers ───────────────────────────────────────────────────

function mapBackendStatusToStage(status: BackendOrder['status']): OrderStatus {
  switch (status) {
    case 'PENDING':
      return 'placed'
    case 'PACKED':
      return 'processing'
    case 'OUT_FOR_DELIVERY':
      return 'out_for_delivery'
    case 'DELIVERED':
    default:
      return 'delivered'
  }
}

function toActiveOrder(order: BackendOrder): ActiveOrder {
  const customerLat = order.latitude || MOCK_ACTIVE_ORDER.customerLat
  const customerLng = order.longitude || MOCK_ACTIVE_ORDER.customerLng
  return {
    trackingId: order.trackingCode,
    eta: order.dueBy || 'Today',
    etaDate: order.createdAt
      ? new Date(order.createdAt).toLocaleDateString()
      : 'Scheduled Today',
    packageWeight: `${order.weight} kg`,
    packageVolume: `${order.volume} m³`,
    packageDescription: order.address,
    currentStatus: mapBackendStatusToStage(order.status),
    stages: MOCK_ACTIVE_ORDER.stages,
    customerLat,
    customerLng,
    truckLat: order.status === 'DELIVERED' ? customerLat : customerLat - 0.025,
    truckLng: order.status === 'DELIVERED' ? customerLng : customerLng - 0.032,
  }
}

function toPastOrder(order: BackendOrder): PastOrder {
  return {
    id: order.id,
    orderId: order.trackingCode,
    date: order.createdAt
      ? new Date(order.createdAt).toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : 'Recent',
    description: order.address,
    weight: `${order.weight} kg`,
    status: order.status === 'CANCELLED' ? 'Cancelled' : 'Delivered',
    amount: `₹${Math.round(order.value).toLocaleString()}`,
  }
}

// ─── Main Dashboard Page ──────────────────────────────────────────────────────

interface CustomerDashboardPageProps {
  onCountsLoaded?: (counts: { active: number; past: number }) => void
}

const CustomerDashboardPage: React.FC<CustomerDashboardPageProps> = ({ onCountsLoaded }) => {
  const [activeOrder, setActiveOrder] = useState<ActiveOrder>(MOCK_ACTIVE_ORDER)
  const [activeOtp, setActiveOtp] = useState<string | null>(null)
  const [pastOrders, setPastOrders] = useState<PastOrder[]>(MOCK_PAST_ORDERS)
  const [loading, setLoading] = useState(true)

  // Tracking search bar state
  const [trackCode, setTrackCode] = useState('')
  const [trackingLoading, setTrackingLoading] = useState(false)
  const [trackingError, setTrackingError] = useState<string | null>(null)
  const [trackedResult, setTrackedResult] = useState<ActiveOrder | null>(null)

  useEffect(() => {
    let mounted = true
    const loadOrders = async () => {
      try {
        const list = await ordersApi.list()
        if (!mounted || list.length === 0) return

        const activeCandidate =
          list.find(o => o.status === 'OUT_FOR_DELIVERY') ??
          list.find(o => o.status === 'PACKED' || o.status === 'PENDING') ??
          list[0]

        setActiveOrder(toActiveOrder(activeCandidate))
        setActiveOtp(activeCandidate.otp ?? null)

        const activeCount = list.filter(
          o => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
        ).length
        const historyList = list
          .filter(o => o.status === 'DELIVERED' || o.status === 'CANCELLED')
          .map(toPastOrder)
        if (historyList.length > 0) {
          setPastOrders(historyList)
        }
        onCountsLoaded?.({ active: Math.max(activeCount, activeCandidate ? 1 : 0), past: historyList.length })
      } catch {
        // Fallback smoothly to MOCK_ACTIVE_ORDER and MOCK_PAST_ORDERS in Demo Mode
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadOrders()
    return () => {
      mounted = false
    }
  }, [onCountsLoaded])

  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = trackCode.trim()
    if (!code) return

    setTrackingLoading(true)
    setTrackingError(null)
    setTrackedResult(null)

    try {
      const found = await ordersApi.track(code)
      const mapped = toActiveOrder(found)
      setTrackedResult(mapped)
      setActiveOrder(mapped)
      setActiveOtp(found.otp ?? null)
    } catch (err) {
      if (isNetworkError(err)) {
        const normalized = code.toUpperCase()
        if (MOCK_ACTIVE_ORDER.trackingId.toUpperCase().includes(normalized)) {
          setTrackedResult(MOCK_ACTIVE_ORDER)
        } else {
          const pastMatch = MOCK_PAST_ORDERS.find(p =>
            p.orderId.toUpperCase().includes(normalized)
          )
          if (pastMatch) {
            setTrackedResult({
              trackingId: pastMatch.orderId,
              eta: pastMatch.status,
              etaDate: pastMatch.date,
              packageWeight: pastMatch.weight,
              packageVolume: '0.45 m³',
              packageDescription: pastMatch.description,
              currentStatus: 'delivered',
              stages: MOCK_ACTIVE_ORDER.stages,
              customerLat: MOCK_ACTIVE_ORDER.customerLat,
              customerLng: MOCK_ACTIVE_ORDER.customerLng,
              truckLat: MOCK_ACTIVE_ORDER.customerLat,
              truckLng: MOCK_ACTIVE_ORDER.customerLng,
            })
          } else {
            setTrackingError(`No shipment found matching "${code}" in Demo Mode.`)
          }
        }
      } else {
        setTrackingError(extractApiErrorMessage(err, `Tracking code "${code}" not found.`))
      }
    } finally {
      setTrackingLoading(false)
    }
  }

  return (
    <div className="space-y-8 pb-12">
      {/* ── Tracking Search Bar ── */}
      <form
        onSubmit={handleTrackSearch}
        className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center shadow-lg"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="customer-track-input"
            type="text"
            value={trackCode}
            onChange={e => setTrackCode(e.target.value)}
            placeholder="Track any shipment by code (e.g., SFO-TRK-1001)…"
            className="w-full pl-10 pr-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-400 outline-none focus:border-indigo-500"
          />
        </div>
        <button
          id="customer-track-btn"
          type="submit"
          disabled={trackingLoading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 text-white text-sm font-semibold shadow-lg shadow-indigo-500/25 transition-all disabled:opacity-60"
        >
          {trackingLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Tracking…
            </>
          ) : (
            <>
              <Search className="w-4 h-4" />
              Track Shipment
            </>
          )}
        </button>
      </form>

      {trackingError && (
        <div className="px-4 py-3 rounded-xl bg-red-500/15 border border-red-500/30 text-sm text-red-200 flex items-center justify-between">
          <span>{trackingError}</span>
          <button
            type="button"
            onClick={() => setTrackingError(null)}
            className="text-red-300 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {trackedResult && (
        <div className="px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-sm text-emerald-200 flex flex-wrap items-center justify-between gap-2">
          <span>
            Loaded tracking details for <strong className="font-mono text-white">{trackedResult.trackingId}</strong> — ETA {trackedResult.eta}
          </span>
          {activeOtp && (
            <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-xs font-bold text-white">
              Delivery OTP: {activeOtp}
            </span>
          )}
        </div>
      )}

      {/* ── Active Order Section ── */}
      <section id="active-order-section">
        <div className="flex items-center justify-between gap-2">
          <SectionHeader
            icon={<Package className="w-5 h-5" />}
            title="Active Shipment"
            subtitle="Real-time status of your current order"
          />
          {activeOtp && (
            <span className="mb-4 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-xs font-bold text-indigo-200">
              Delivery OTP: {activeOtp}
            </span>
          )}
        </div>
        {loading ? (
          <div className="bg-white rounded-2xl p-8 border border-slate-100 shadow-lg flex items-center justify-center gap-3 text-slate-500 text-sm">
            <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
            Loading your shipments…
          </div>
        ) : (
          <ActiveOrderCard order={activeOrder} />
        )}
      </section>

      {/* ── Map & Driver Split ── */}
      <section id="map-driver-section">
        <SectionHeader
          icon={<MapPin className="w-5 h-5" />}
          title="Delivery Tracking"
          subtitle="Live driver location and contact details"
        />
        <TrackingMapSection />
      </section>

      {/* ── Order History ── */}
      <section id="order-history-section">
        <SectionHeader
          icon={<User className="w-5 h-5" />}
          title="Order History & Invoices"
          subtitle="All your past orders and downloadable invoices"
        />
        {loading ? (
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-lg text-sm text-slate-500 flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            Loading order history…
          </div>
        ) : (
          <OrderHistorySection orders={pastOrders} />
        )}
      </section>
    </div>
  )
}

export default CustomerDashboardPage
