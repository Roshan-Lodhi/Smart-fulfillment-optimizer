import React, { useEffect, useRef, useState, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, CircleMarker } from 'react-leaflet'
import L from 'leaflet'
import { motion, AnimatePresence } from 'framer-motion'
import { OptimizationResult, RouteStop, DriverLocation } from '../../types'
import { Layers, ZoomIn, ZoomOut, Maximize2, Navigation } from 'lucide-react'
import clsx from 'clsx'

// ─── Custom Marker Icons ──────────────────────────────────────────────────────

const createMarkerIcon = (color: string, size = 32, pulse = false) => {
  const pulseHtml = pulse
    ? `<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);
        width:${size + 8}px;height:${size + 8}px;border-radius:50%;
        border:2px solid ${color};animation:pulse 2s infinite;opacity:0.5"></div>`
    : ''

  return L.divIcon({
    className: '',
    html: `
      <div style="position:relative;display:flex;align-items:center;justify-content:center;">
        ${pulseHtml}
        <div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};
          border:3px solid rgba(255,255,255,0.9);box-shadow:0 4px 20px ${color}80;
          display:flex;align-items:center;justify-content:center;position:relative;z-index:1;">
        </div>
      </div>`,
    iconSize: [size + 16, size + 16],
    iconAnchor: [(size + 16) / 2, (size + 16) / 2],
    popupAnchor: [0, -(size + 8)],
  })
}

const warehouseIcon = L.divIcon({
  className: '',
  html: `<div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,#6366f1,#4f46e5);
    border:3px solid rgba(255,255,255,0.9);box-shadow:0 4px 24px rgba(99,102,241,0.6);
    display:flex;align-items:center;justify-content:center;font-size:18px;">🏭</div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -25],
})

const selectedIcon = createMarkerIcon('#3b82f6')
const rejectedIcon = createMarkerIcon('#64748b')
const deliveredIcon = createMarkerIcon('#10b981')
const failedIcon = createMarkerIcon('#ef4444')
const driverIcon = L.divIcon({
  className: '',
  html: `<div style="width:38px;height:38px;border-radius:50%;
    background:linear-gradient(135deg,#f59e0b,#d97706);
    border:3px solid rgba(255,255,255,0.9);
    box-shadow:0 4px 24px rgba(245,158,11,0.6);
    display:flex;align-items:center;justify-content:center;font-size:18px;
    position:relative;">
    🚛
    <div style="position:absolute;top:-4px;right:-4px;width:12px;height:12px;
    border-radius:50%;background:#10b981;border:2px solid #0f172a;animation:pulse 2s infinite"></div>
    </div>`,
  iconSize: [38, 38],
  iconAnchor: [19, 19],
  popupAnchor: [0, -25],
})

// ─── Map Tile Layers ──────────────────────────────────────────────────────────

const TILE_LAYERS = {
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '©OpenStreetMap ©CARTO',
    label: 'Dark',
  },
  light: {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '©OpenStreetMap contributors',
    label: 'Light',
  },
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: '©ESRI',
    label: 'Satellite',
  },
}

// ─── Animated Truck ──────────────────────────────────────────────────────────

interface AnimatedTruckProps {
  coordinates: [number, number][]
  currentIndex: number
}

const AnimatedTruck: React.FC<AnimatedTruckProps> = ({ coordinates, currentIndex }) => {
  if (!coordinates[currentIndex]) return null
  return (
    <Marker
      position={coordinates[currentIndex]}
      icon={driverIcon}
    />
  )
}

// ─── Map Controls ─────────────────────────────────────────────────────────────

const MapController: React.FC<{ center?: [number, number]; zoom?: number }> = ({ center, zoom }) => {
  const map = useMap()
  useEffect(() => {
    if (center) map.setView(center, zoom || map.getZoom())
  }, [center, zoom, map])
  return null
}

// ─── Route Popup ─────────────────────────────────────────────────────────────

const StopPopup: React.FC<{ stop: RouteStop; index: number }> = ({ stop, index }) => (
  <div className="min-w-[220px]">
    <div className="flex items-center gap-2 mb-3">
      <div className="w-6 h-6 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold">
        {index}
      </div>
      <div>
        <p className="font-semibold text-slate-100 text-sm">{stop.customerName}</p>
        <p className="text-[10px] text-slate-400">Order #{stop.orderNumber || stop.orderId?.slice(-6)}</p>
      </div>
    </div>
    <div className="space-y-1.5 text-xs">
      <div className="flex items-start gap-1.5 text-slate-300">
        <span className="text-slate-500 mt-0.5">📍</span>
        <span className="break-words">{stop.address}</span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 mt-2">
        <div className="bg-dark-700/60 rounded-lg p-1.5">
          <p className="text-[10px] text-slate-500">Weight</p>
          <p className="font-semibold text-slate-200">{stop.weightKg?.toFixed(1)}kg</p>
        </div>
        <div className="bg-dark-700/60 rounded-lg p-1.5">
          <p className="text-[10px] text-slate-500">Volume</p>
          <p className="font-semibold text-slate-200">{stop.volumeCbm?.toFixed(3)}m³</p>
        </div>
        <div className="bg-dark-700/60 rounded-lg p-1.5">
          <p className="text-[10px] text-slate-500">Value</p>
          <p className="font-semibold text-emerald-400">₹{stop.orderValue?.toLocaleString()}</p>
        </div>
        <div className="bg-dark-700/60 rounded-lg p-1.5">
          <p className="text-[10px] text-slate-500">ETA</p>
          <p className="font-semibold text-amber-400">{stop.etaMinutes}min</p>
        </div>
      </div>
      {stop.distanceFromPreviousKm !== undefined && (
        <p className="text-slate-500 text-[10px] mt-1">
          📏 {stop.distanceFromPreviousKm.toFixed(2)}km from previous stop
        </p>
      )}
      {stop.isCod && (
        <div className="mt-1 px-2 py-1 bg-amber-500/20 border border-amber-500/30 rounded-lg">
          <p className="text-amber-400 text-[10px] font-semibold">💵 COD: ₹{stop.codAmount?.toLocaleString()}</p>
        </div>
      )}
    </div>
    <div className={clsx(
      'mt-2 px-2 py-1 rounded-lg text-[10px] font-semibold text-center',
      stop.status === 'DELIVERED' ? 'bg-emerald-500/20 text-emerald-400' :
      stop.status === 'FAILED' ? 'bg-red-500/20 text-red-400' :
      stop.status === 'ARRIVED' ? 'bg-blue-500/20 text-blue-400' :
      'bg-dark-700/60 text-slate-400'
    )}>
      {stop.status}
    </div>
  </div>
)

// ─── Main Map Component ───────────────────────────────────────────────────────

interface SFOMapProps {
  result?: OptimizationResult | null
  driverLocation?: DriverLocation | null
  driverTrail?: [number, number][]
  isAnimating?: boolean
  animationIndex?: number
  className?: string
}

const SFOMap: React.FC<SFOMapProps> = ({
  result,
  driverLocation,
  driverTrail,
  isAnimating,
  animationIndex = 0,
  className,
}) => {
  const [tileLayer, setTileLayer] = useState<'dark' | 'light' | 'satellite'>('dark')
  const [showLayerMenu, setShowLayerMenu] = useState(false)
  const mapRef = useRef<L.Map | null>(null)

  // Default center (India)
  const defaultCenter: [number, number] = [20.5937, 78.9629]
  const mapCenter: [number, number] = result
    ? [result.warehouseLatitude, result.warehouseLongitude]
    : defaultCenter

  const routeCoords: [number, number][] = result?.routeCoordinates?.map(c => [c[0], c[1]]) || []

  const getRejectedOrders = () =>
    result?.routeStops
      ? result.rejectedOrderIds?.map(id => {
          // We don't have coords for rejected directly — show as dim markers
        })
      : []

  return (
    <div className={clsx('relative w-full h-full rounded-2xl overflow-hidden', className)}>
      <MapContainer
        center={mapCenter}
        zoom={result ? 11 : 5}
        className="w-full h-full"
        zoomControl={false}
        ref={mapRef}
      >
        {/* Tile Layer */}
        <TileLayer
          url={TILE_LAYERS[tileLayer].url}
          attribution={TILE_LAYERS[tileLayer].attribution}
          maxZoom={19}
        />

        {/* Map controller */}
        <MapController center={mapCenter} zoom={result ? 11 : 5} />

        {/* Warehouse Marker */}
        {result && (
          <Marker
            position={[result.warehouseLatitude, result.warehouseLongitude]}
            icon={warehouseIcon}
          >
            <Popup className="custom-popup">
              <div className="min-w-[180px]">
                <p className="font-bold text-slate-100 text-sm">🏭 {result.warehouseName}</p>
                <p className="text-xs text-slate-400 mt-1">{result.warehouseAddress}</p>
                <div className="mt-2 grid grid-cols-2 gap-1">
                  <div className="bg-dark-700/60 rounded-lg p-1.5 text-xs">
                    <p className="text-slate-500">Orders</p>
                    <p className="font-bold text-slate-200">{result.selectedOrders}</p>
                  </div>
                  <div className="bg-dark-700/60 rounded-lg p-1.5 text-xs">
                    <p className="text-slate-500">Distance</p>
                    <p className="font-bold text-slate-200">{result.totalDistanceKm.toFixed(1)}km</p>
                  </div>
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Route Polyline (road path from OSRM) */}
        {routeCoords.length > 1 && (
          <>
            {/* Glow effect layer */}
            <Polyline
              positions={routeCoords}
              pathOptions={{
                color: '#1d4ed8',
                weight: 8,
                opacity: 0.2,
              }}
            />
            {/* Main route line */}
            <Polyline
              positions={routeCoords}
              pathOptions={{
                color: '#3b82f6',
                weight: 3,
                opacity: 0.9,
                dashArray: isAnimating ? '10 5' : undefined,
              }}
            />
          </>
        )}

        {/* Selected Order Markers */}
        {result?.routeStops?.map((stop, idx) => (
          <Marker
            key={stop.orderId}
            position={[stop.latitude, stop.longitude]}
            icon={
              stop.status === 'DELIVERED' ? deliveredIcon :
              stop.status === 'FAILED' ? failedIcon :
              selectedIcon
            }
          >
            <Popup className="custom-popup" maxWidth={280}>
              <StopPopup stop={stop} index={idx + 1} />
            </Popup>
          </Marker>
        ))}

        {/* Sequence numbers overlay */}
        {result?.routeStops?.map((stop, idx) => (
          <CircleMarker
            key={`seq-${stop.orderId}`}
            center={[stop.latitude, stop.longitude]}
            radius={0}
          />
        ))}

        {/* Driver Location */}
        {driverLocation && (
          <Marker
            position={[driverLocation.latitude, driverLocation.longitude]}
            icon={driverIcon}
          >
            <Popup>
              <div>
                <p className="font-bold text-slate-100">🚛 Driver Location</p>
                <p className="text-xs text-slate-400 mt-1">
                  Speed: {driverLocation.speedKmh?.toFixed(1) || 0} km/h
                </p>
                <p className="text-[10px] text-slate-500">
                  Updated: {driverLocation.recordedAt
                    ? new Date(driverLocation.recordedAt).toLocaleTimeString()
                    : 'Now'}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Driver Trail */}
        {driverTrail && driverTrail.length > 1 && (
          <Polyline
            positions={driverTrail}
            pathOptions={{
              color: '#f59e0b',
              weight: 3,
              opacity: 0.7,
              dashArray: '6 4',
            }}
          />
        )}

        {/* Animated truck position */}
        {isAnimating && routeCoords.length > 0 && (
          <AnimatedTruck
            coordinates={routeCoords}
            currentIndex={Math.min(animationIndex, routeCoords.length - 1)}
          />
        )}
      </MapContainer>

      {/* ── Map Overlay Controls ── */}

      {/* Layer switcher */}
      <div className="absolute top-4 right-4 z-[1000]">
        <div className="relative">
          <button
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className="w-9 h-9 glass-card flex items-center justify-center text-slate-400 hover:text-slate-200 border border-dark-700/80 shadow-lg"
          >
            <Layers className="w-4 h-4" />
          </button>
          <AnimatePresence>
            {showLayerMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="absolute right-0 top-11 glass-card border border-dark-700/80 shadow-2xl p-2 min-w-[130px]"
              >
                {(Object.keys(TILE_LAYERS) as ('dark' | 'light' | 'satellite')[]).map(key => (
                  <button
                    key={key}
                    onClick={() => { setTileLayer(key); setShowLayerMenu(false) }}
                    className={clsx(
                      'w-full text-left px-3 py-2 text-xs rounded-lg transition-all',
                      tileLayer === key
                        ? 'bg-primary-600/30 text-primary-300'
                        : 'text-slate-400 hover:bg-dark-700/60 hover:text-slate-200'
                    )}
                  >
                    {TILE_LAYERS[key].label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Stats overlay */}
      {result && (
        <div className="absolute bottom-4 left-4 z-[1000] flex gap-2 flex-wrap">
          <div className="glass-card px-3 py-2 border border-dark-700/80 shadow-lg">
            <p className="text-[10px] text-slate-500">Distance</p>
            <p className="text-sm font-bold text-slate-200">{result.totalDistanceKm.toFixed(1)}km</p>
          </div>
          <div className="glass-card px-3 py-2 border border-dark-700/80 shadow-lg">
            <p className="text-[10px] text-slate-500">Stops</p>
            <p className="text-sm font-bold text-blue-400">{result.selectedOrders}</p>
          </div>
          <div className="glass-card px-3 py-2 border border-dark-700/80 shadow-lg">
            <p className="text-[10px] text-slate-500">Profit</p>
            <p className="text-sm font-bold text-emerald-400">₹{result.estimatedProfit?.toFixed(0)}</p>
          </div>
          <div className="glass-card px-3 py-2 border border-dark-700/80 shadow-lg">
            <p className="text-[10px] text-slate-500">Algorithm</p>
            <p className="text-sm font-bold text-purple-400 uppercase text-[10px]">
              {result.algorithmUsed?.replace('_', ' ')}
            </p>
          </div>
        </div>
      )}

      {/* No data state */}
      {!result && (
        <div className="absolute inset-0 flex items-center justify-center z-[1000] pointer-events-none">
          <div className="glass-card px-6 py-5 text-center border border-dark-700/80">
            <Navigation className="w-8 h-8 text-primary-400 mx-auto mb-2 opacity-60" />
            <p className="text-sm font-semibold text-slate-300">No Route Loaded</p>
            <p className="text-xs text-slate-500 mt-1">Run optimization to see the route</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default SFOMap
