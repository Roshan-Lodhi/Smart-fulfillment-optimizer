import React, { useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet'
import L from 'leaflet'
import { Zap, ChevronDown, Package, Truck, Route, Info, CheckSquare, Square } from 'lucide-react'

// ─── Leaflet icon fix (CRA/Vite webpack asset issue) ──────────────────────────
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

// ─── Custom Markers ───────────────────────────────────────────────────────────

const warehouseIcon = L.divIcon({
  html: `
    <div style="
      width: 36px; height: 36px;
      background: linear-gradient(135deg, #2563eb, #1d4ed8);
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 3px solid white;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.5);
    "></div>
    <div style="
      position: absolute; top: 50%; left: 50%;
      transform: translate(-50%, -50%) rotate(45deg);
      font-size: 16px; line-height: 1;
      margin-top: -4px;
    ">🏭</div>
  `,
  className: '',
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -40],
})

const customerIcon = (selected: boolean) => L.divIcon({
  html: `
    <div style="
      width: 28px; height: 28px;
      background: ${selected ? 'linear-gradient(135deg, #16a34a, #15803d)' : 'linear-gradient(135deg, #f97316, #ea580c)'};
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      border: 2px solid white;
      box-shadow: 0 3px 10px rgba(0,0,0,0.3);
    "></div>
    <div style="
      position: absolute; top: 50%; left: 50%;
      transform: translate(-50%, -50%) rotate(45deg);
      font-size: 12px; line-height: 1;
      margin-top: -3px;
    ">${selected ? '✓' : '📦'}</div>
  `,
  className: '',
  iconSize: [28, 28],
  iconAnchor: [14, 28],
  popupAnchor: [0, -32],
})

// ─── Mock Data ────────────────────────────────────────────────────────────────

const WAREHOUSE = { lat: 19.0760, lng: 72.8777, name: 'Mumbai Central Depot' }

const PENDING_ORDERS = [
  { id: 'ORD-002', customer: 'Priya Nair',      city: 'Pune',     lat: 18.5204, lng: 73.8567, weight: 5.2,  volume: 0.42 },
  { id: 'ORD-005', customer: 'Kiran Mehta',     city: 'Nagpur',   lat: 21.1458, lng: 79.0882, weight: 15.7, volume: 1.10 },
  { id: 'ORD-007', customer: 'Anil Desai',      city: 'Nashik',   lat: 19.9975, lng: 73.7898, weight: 8.3,  volume: 0.65 },
  { id: 'ORD-009', customer: 'Geeta Iyer',      city: 'Thane',    lat: 19.2183, lng: 72.9781, weight: 3.5,  volume: 0.30 },
  { id: 'ORD-011', customer: 'Rohit Sharma',    city: 'Navi Mumbai', lat: 19.0330, lng: 73.0297, weight: 6.8, volume: 0.50 },
]

const VEHICLES = [
  { id: 'v001', label: 'MH-04-AB-1234 (Tata Ace Gold)', maxWeight: 750, maxVolume: 6.5 },
  { id: 'v002', label: 'MH-04-CD-5678 (Mahindra Bolero)', maxWeight: 1200, maxVolume: 9.2 },
  { id: 'v005', label: 'MH-04-IJ-7890 (Ashok Leyland Dost)', maxWeight: 1500, maxVolume: 11.0 },
]

// ─── Route Planner Page ───────────────────────────────────────────────────────

const RoutePlannerPage: React.FC = () => {
  const [selectedVehicle, setSelectedVehicle] = useState(VEHICLES[0].id)
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set())
  const [optimized, setOptimized] = useState(false)
  const [isRunning, setIsRunning] = useState(false)

  const vehicle = VEHICLES.find(v => v.id === selectedVehicle)!

  const toggleOrder = (id: string) => {
    setSelectedOrders(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
    setOptimized(false)
  }

  const totalWeight = PENDING_ORDERS
    .filter(o => selectedOrders.has(o.id))
    .reduce((sum, o) => sum + o.weight, 0)

  const totalVolume = PENDING_ORDERS
    .filter(o => selectedOrders.has(o.id))
    .reduce((sum, o) => sum + o.volume, 0)

  const weightPct = (totalWeight / vehicle.maxWeight) * 100
  const volumePct = (totalVolume / vehicle.maxVolume) * 100
  const overCapacity = weightPct > 100 || volumePct > 100

  const handleOptimize = async () => {
    if (selectedOrders.size === 0) return
    setIsRunning(true)
    await new Promise(r => setTimeout(r, 1800))
    setIsRunning(false)
    setOptimized(true)
  }

  // Route line: warehouse → selected orders in sequence
  const routePositions: [number, number][] = [
    [WAREHOUSE.lat, WAREHOUSE.lng],
    ...PENDING_ORDERS
      .filter(o => selectedOrders.has(o.id))
      .map(o => [o.lat, o.lng] as [number, number]),
    [WAREHOUSE.lat, WAREHOUSE.lng], // return
  ]

  return (
    <div className="space-y-5 max-w-[1400px]">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Route Planner</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Select a vehicle and orders, then run optimization to generate the best route.
        </p>
      </div>

      {/* Split Screen */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 h-[calc(100vh-220px)] min-h-[500px]">
        {/* ─── Left Panel ───────────────────────────────────────────── */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
              <Truck className="w-4 h-4 text-blue-500" />
              Select Vehicle
            </h3>

            {/* Vehicle Dropdown */}
            <div className="relative">
              <select
                value={selectedVehicle}
                onChange={e => { setSelectedVehicle(e.target.value); setOptimized(false) }}
                className="w-full pl-3 pr-8 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-700 bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 appearance-none"
              >
                {VEHICLES.map(v => <option key={v.id} value={v.id}>{v.label}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>

            {/* Capacity Preview */}
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="p-2.5 bg-slate-50 rounded-xl text-xs">
                <p className="text-slate-400 mb-1">Max Weight</p>
                <p className="font-bold text-slate-700">{vehicle.maxWeight} kg</p>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-xl text-xs">
                <p className="text-slate-400 mb-1">Max Volume</p>
                <p className="font-bold text-slate-700">{vehicle.maxVolume} cbm</p>
              </div>
            </div>
          </div>

          {/* Order List */}
          <div className="flex-1 overflow-y-auto p-4">
            <h3 className="text-sm font-bold text-slate-700 mb-3 flex items-center gap-2">
              <Package className="w-4 h-4 text-blue-500" />
              Pending Orders ({PENDING_ORDERS.length})
            </h3>

            <div className="space-y-2">
              {PENDING_ORDERS.map(order => {
                const isSelected = selectedOrders.has(order.id)
                return (
                  <button
                    key={order.id}
                    onClick={() => toggleOrder(order.id)}
                    className={`w-full flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all duration-200 ${
                      isSelected
                        ? 'bg-blue-50 border-blue-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {isSelected
                      ? <CheckSquare className="w-4 h-4 text-blue-600 flex-shrink-0 mt-0.5" />
                      : <Square className="w-4 h-4 text-slate-300 flex-shrink-0 mt-0.5" />
                    }
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono font-semibold text-blue-600">{order.id}</span>
                        <span className="text-xs text-slate-400">{order.city}</span>
                      </div>
                      <p className="text-sm font-semibold text-slate-700 truncate mt-0.5">{order.customer}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                        <span>{order.weight} kg</span>
                        <span>{order.volume} cbm</span>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Footer: Load Summary + Optimize */}
          <div className="p-4 border-t border-slate-100 space-y-3">
            {/* Load Summary */}
            {selectedOrders.size > 0 && (
              <div className={`p-3 rounded-xl text-xs space-y-2 ${overCapacity ? 'bg-red-50 border border-red-200' : 'bg-blue-50 border border-blue-100'}`}>
                <p className="font-semibold text-slate-700">{selectedOrders.size} order{selectedOrders.size !== 1 ? 's' : ''} selected</p>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Weight: {totalWeight.toFixed(1)} / {vehicle.maxWeight} kg</span>
                  <span className={`font-bold ${weightPct > 100 ? 'text-red-600' : 'text-blue-600'}`}>
                    {weightPct.toFixed(0)}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Volume: {totalVolume.toFixed(2)} / {vehicle.maxVolume} cbm</span>
                  <span className={`font-bold ${volumePct > 100 ? 'text-red-600' : 'text-blue-600'}`}>
                    {volumePct.toFixed(0)}%
                  </span>
                </div>
                {overCapacity && (
                  <p className="text-red-600 font-medium flex items-center gap-1">
                    <Info className="w-3 h-3" /> Exceeds vehicle capacity!
                  </p>
                )}
              </div>
            )}

            {/* Optimize Button */}
            <button
              onClick={handleOptimize}
              disabled={selectedOrders.size === 0 || isRunning || overCapacity}
              className={`w-full flex items-center justify-center gap-2.5 py-3 font-bold text-sm rounded-xl transition-all duration-200 ${
                selectedOrders.size === 0 || overCapacity
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : isRunning
                  ? 'bg-blue-400 text-white cursor-not-allowed'
                  : 'bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-500/30 hover:-translate-y-0.5'
              }`}
            >
              {isRunning ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Running Optimization…
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  {optimized ? '✓ Route Optimized' : 'Run Optimization'}
                </>
              )}
            </button>

            {optimized && (
              <div className="flex items-center gap-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl">
                <Route className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                <p className="text-xs text-emerald-700 font-medium">
                  Optimal route calculated — estimated savings: 18% fuel
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ─── Right Panel: Map ──────────────────────────────────────── */}
        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden relative">
          <div className="absolute top-3 left-3 z-[1000] bg-white/90 backdrop-blur-sm border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full" />
            Live Map — Maharashtra, India
          </div>

          <MapContainer
            center={[WAREHOUSE.lat, WAREHOUSE.lng]}
            zoom={7}
            style={{ height: '100%', width: '100%', minHeight: '400px' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Warehouse Marker */}
            <Marker position={[WAREHOUSE.lat, WAREHOUSE.lng]} icon={warehouseIcon}>
              <Popup>
                <div className="text-sm">
                  <strong className="text-blue-700">🏭 Warehouse Depot</strong>
                  <p className="text-slate-600 mt-1">{WAREHOUSE.name}</p>
                  <p className="text-xs text-slate-400">19.0760°N, 72.8777°E</p>
                </div>
              </Popup>
            </Marker>

            {/* Customer Markers */}
            {PENDING_ORDERS.map(order => (
              <Marker
                key={order.id}
                position={[order.lat, order.lng]}
                icon={customerIcon(selectedOrders.has(order.id))}
              >
                <Popup>
                  <div className="text-sm">
                    <strong className="text-orange-600">{order.customer}</strong>
                    <p className="text-slate-500 text-xs mt-1">{order.id} · {order.city}</p>
                    <p className="text-xs text-slate-400">{order.weight} kg · {order.volume} cbm</p>
                    {selectedOrders.has(order.id) && (
                      <span className="inline-block mt-1 px-2 py-0.5 bg-emerald-100 text-emerald-700 text-xs rounded-full font-semibold">
                        Selected ✓
                      </span>
                    )}
                  </div>
                </Popup>
              </Marker>
            ))}

            {/* Route Polyline (shown after optimization) */}
            {optimized && routePositions.length > 2 && (
              <Polyline
                positions={routePositions}
                pathOptions={{
                  color: '#2563eb',
                  weight: 3,
                  opacity: 0.8,
                  dashArray: '8, 4',
                }}
              />
            )}
          </MapContainer>
        </div>
      </div>
    </div>
  )
}

export default RoutePlannerPage
