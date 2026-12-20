import React, { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { DeliveryStop } from '../driverData'

// ─── Fix default Leaflet icon paths broken by Vite ────────────────────────────
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl })

// ─── Custom SVG Marker factory ────────────────────────────────────────────────

function makeMarkerIcon(color: string, label: string | number) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
      <defs>
        <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="rgba(0,0,0,0.4)" />
        </filter>
      </defs>
      <path d="M16 2C9.4 2 4 7.4 4 14c0 9 12 26 12 26S28 23 28 14C28 7.4 22.6 2 16 2z"
            fill="${color}" stroke="white" stroke-width="1.5" filter="url(#shadow)" />
      <text x="16" y="17" text-anchor="middle" dominant-baseline="middle"
            font-family="Inter,sans-serif" font-size="10" font-weight="700" fill="white">
        ${label}
      </text>
    </svg>`
  return L.divIcon({
    html: svg,
    className: '',
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -44],
  })
}

const DRIVER_ICON = L.divIcon({
  html: `
    <div style="
      width:36px;height:36px;
      background:linear-gradient(135deg,#0ea5e9,#06b6d4);
      border:3px solid white;
      border-radius:50%;
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 4px 14px rgba(14,165,233,0.6);
    ">
      <svg viewBox="0 0 24 24" fill="white" width="18" height="18">
        <path d="M20 8h-3V4H3c-1.1 0-2 .9-2 2v11h2c0 1.66 1.34 3 3 3s3-1.34 3-3h6c0 1.66 1.34 3 3 3s3-1.34 3-3h2v-5l-3-4zm-.5 1.5L21 12H17V9.5h2.5zM6 18c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm13 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/>
      </svg>
    </div>`,
  className: '',
  iconSize: [36, 36],
  iconAnchor: [18, 18],
  popupAnchor: [0, -20],
})

// ─── Map auto-fit helper ───────────────────────────────────────────────────────

interface FitBoundsProps {
  positions: [number, number][]
}

const FitBounds: React.FC<FitBoundsProps> = ({ positions }) => {
  const map = useMap()
  useEffect(() => {
    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions)
      map.fitBounds(bounds, { padding: [32, 32] })
    }
  }, [map, positions])
  return null
}

// ─── Component ────────────────────────────────────────────────────────────────

interface DriverMapProps {
  stops: DeliveryStop[]
  driverLat?: number
  driverLng?: number
}

const statusColors: Record<DeliveryStop['status'], string> = {
  completed: '#10b981',
  next: '#0ea5e9',
  pending: '#64748b',
}

const DriverMap: React.FC<DriverMapProps> = ({
  stops,
  driverLat = 18.5912,
  driverLng = 73.7389,
}) => {
  const routePositions: [number, number][] = stops.map(s => [s.lat, s.lng])
  const allPositions: [number, number][] = [[driverLat, driverLng], ...routePositions]

  return (
    <div
      id="driver-map-container"
      className="w-full h-full min-h-[300px] rounded-2xl overflow-hidden border border-dark-700/50 shadow-xl"
    >
      <MapContainer
        center={[driverLat, driverLng]}
        zoom={12}
        style={{ width: '100%', height: '100%' }}
        zoomControl={true}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <FitBounds positions={allPositions} />

        {/* Route polyline */}
        <Polyline
          positions={routePositions}
          pathOptions={{
            color: '#0ea5e9',
            weight: 3,
            opacity: 0.7,
            dashArray: '8 5',
          }}
        />

        {/* Driver location */}
        <Marker position={[driverLat, driverLng]} icon={DRIVER_ICON}>
          <Popup>
            <div style={{ fontFamily: 'Inter, sans-serif', padding: '4px' }}>
              <p style={{ fontWeight: 700, color: '#0ea5e9', margin: 0 }}>📍 Your Location</p>
              <p style={{ color: '#94a3b8', fontSize: '12px', margin: '2px 0 0' }}>Current position</p>
            </div>
          </Popup>
        </Marker>

        {/* Delivery stop markers */}
        {stops.map(stop => (
          <Marker
            key={stop.id}
            position={[stop.lat, stop.lng]}
            icon={makeMarkerIcon(statusColors[stop.status], stop.stopNumber)}
          >
            <Popup>
              <div style={{ fontFamily: 'Inter, sans-serif', padding: '4px', minWidth: '160px' }}>
                <p style={{
                  fontWeight: 700,
                  color: stop.status === 'next' ? '#0ea5e9' : stop.status === 'completed' ? '#10b981' : '#94a3b8',
                  margin: 0,
                  fontSize: '13px',
                }}>
                  Stop #{stop.stopNumber} — {stop.status.charAt(0).toUpperCase() + stop.status.slice(1)}
                </p>
                <p style={{ color: '#e2e8f0', fontWeight: 600, margin: '4px 0 2px', fontSize: '13px' }}>
                  {stop.customerName}
                </p>
                <p style={{ color: '#94a3b8', margin: 0, fontSize: '11px' }}>{stop.address}</p>
                <p style={{ color: '#94a3b8', margin: '1px 0 4px', fontSize: '11px' }}>{stop.city}</p>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ background: 'rgba(14,165,233,0.15)', color: '#7dd3fc', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 600 }}>
                    ⚖ {stop.weight}
                  </span>
                  <span style={{ background: 'rgba(14,165,233,0.15)', color: '#7dd3fc', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 600 }}>
                    📦 {stop.volume}
                  </span>
                  <span style={{ background: 'rgba(14,165,233,0.15)', color: '#7dd3fc', padding: '2px 8px', borderRadius: '999px', fontSize: '10px', fontWeight: 600 }}>
                    🕐 {stop.eta}
                  </span>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}

export default DriverMap
