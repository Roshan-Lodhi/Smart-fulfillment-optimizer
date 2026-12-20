import React, { useState, useEffect, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Navigation, Activity, Clock, Truck, RefreshCw, Wifi } from 'lucide-react'
import SFOMap from '../../components/map/SFOMap'
import { optimizationApi, trackingApi } from '../../api'
import { OptimizationResult, DriverLocation } from '../../types'
import clsx from 'clsx'

// WebSocket connection via SockJS + STOMP
let stompClient: any = null

const LiveTracking: React.FC = () => {
  const [selectedRouteId, setSelectedRouteId] = useState<string>('')
  const [selectedResult, setSelectedResult] = useState<OptimizationResult | null>(null)
  const [driverLocation, setDriverLocation] = useState<DriverLocation | null>(null)
  const [driverTrail, setDriverTrail] = useState<[number, number][]>([])
  const [wsConnected, setWsConnected] = useState(false)
  const [isSimulating, setIsSimulating] = useState(false)
  const simulationRef = useRef<NodeJS.Timeout | null>(null)

  const { data: routes = [], isLoading } = useQuery({
    queryKey: ['recent-routes'],
    queryFn: optimizationApi.getRecentRoutes,
  })

  // Load route when selected
  useEffect(() => {
    if (!selectedRouteId) return
    const route = routes.find((r: any) => r.id === selectedRouteId)
    if (route) setSelectedResult(route as OptimizationResult)
  }, [selectedRouteId, routes])

  // Connect WebSocket for live updates
  useEffect(() => {
    connectWebSocket()
    return () => disconnectWebSocket()
  }, [])

  const connectWebSocket = async () => {
    try {
      const SockJS = (await import('sockjs-client')).default
      const Stomp = (await import('stompjs')).default
      const socket = new SockJS('/ws')
      stompClient = Stomp.over(socket)
      stompClient.debug = null // suppress logs

      stompClient.connect({}, () => {
        setWsConnected(true)
        stompClient.subscribe('/topic/driver-locations', (message: any) => {
          const location: DriverLocation = JSON.parse(message.body)
          setDriverLocation(location)
          setDriverTrail(prev => [...prev.slice(-100), [location.latitude, location.longitude]])
        })
      }, () => {
        setWsConnected(false)
      })
    } catch (e) {
      setWsConnected(false)
    }
  }

  const disconnectWebSocket = () => {
    if (stompClient?.connected) stompClient.disconnect()
    setWsConnected(false)
  }

  // Simulate driver movement along the route
  const startSimulation = () => {
    if (!selectedResult?.routeCoordinates?.length) return
    setIsSimulating(true)
    setDriverTrail([])

    const coords = selectedResult.routeCoordinates
    let i = 0

    simulationRef.current = setInterval(async () => {
      if (i >= coords.length) {
        clearInterval(simulationRef.current!)
        setIsSimulating(false)
        return
      }

      const [lat, lon] = coords[i]
      const location: DriverLocation = {
        driverId: 'driver-001',
        latitude: lat,
        longitude: lon,
        speedKmh: 45 + Math.random() * 20,
        recordedAt: new Date().toISOString(),
      }

      setDriverLocation(location)
      setDriverTrail(prev => [...prev, [lat, lon]])

      // Also POST to backend
      try {
        await trackingApi.updateLocation('driver-001', lat, lon, location.speedKmh!, selectedRouteId)
      } catch {}

      i++
    }, 800)
  }

  const stopSimulation = () => {
    if (simulationRef.current) clearInterval(simulationRef.current)
    setIsSimulating(false)
  }

  return (
    <div className="flex h-full">
      {/* Map */}
      <div className="flex-1 p-4">
        <SFOMap
          result={selectedResult}
          driverLocation={driverLocation}
          driverTrail={driverTrail}
          className="h-full min-h-[500px]"
        />
      </div>

      {/* Control panel */}
      <div className="w-80 border-l border-dark-700/50 flex flex-col">
        <div className="p-4 border-b border-dark-700/50">
          <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Navigation className="w-4 h-4 text-amber-400" />
            Live Tracking
          </h2>
          <div className="flex items-center gap-2 mt-1.5">
            <div className={clsx('w-2 h-2 rounded-full', wsConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400')} />
            <span className="text-xs text-dark-400">
              {wsConnected ? 'WebSocket Connected' : 'WebSocket Offline'}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Route selector */}
          <div>
            <label className="text-xs font-medium text-dark-400 mb-1.5 block">Select Route</label>
            <select
              value={selectedRouteId}
              onChange={e => setSelectedRouteId(e.target.value)}
              className="input-field"
            >
              <option value="">Select a route...</option>
              {(routes as any[]).map((r: any) => (
                <option key={r.id} value={r.id}>
                  {r.id.slice(-8)} — {r.selectedOrders} stops ({r.totalDistanceKm?.toFixed(1)}km)
                </option>
              ))}
            </select>
          </div>

          {/* Driver info */}
          {driverLocation && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="glass-card p-4 border border-amber-500/20 bg-amber-500/5"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center">
                  <Truck className="w-4 h-4 text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-200">Driver 001</p>
                  <p className="text-[10px] text-dark-500">Active delivery</p>
                </div>
                <div className="ml-auto pulse-dot bg-amber-400" />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-dark-700/40 rounded-lg p-2">
                  <p className="text-dark-500">Speed</p>
                  <p className="font-bold text-slate-200">{driverLocation.speedKmh?.toFixed(0)} km/h</p>
                </div>
                <div className="bg-dark-700/40 rounded-lg p-2">
                  <p className="text-dark-500">Trail Points</p>
                  <p className="font-bold text-slate-200">{driverTrail.length}</p>
                </div>
                <div className="col-span-2 bg-dark-700/40 rounded-lg p-2">
                  <p className="text-dark-500 mb-0.5">Location</p>
                  <p className="font-mono text-[10px] text-slate-300">
                    {driverLocation.latitude.toFixed(6)}, {driverLocation.longitude.toFixed(6)}
                  </p>
                </div>
              </div>
            </motion.div>
          )}

          {/* Simulation controls */}
          <div className="glass-card p-4 border border-dark-700/40">
            <p className="text-xs font-semibold text-slate-200 mb-3">Route Simulation</p>
            <p className="text-[10px] text-dark-500 mb-3">
              Simulate a driver moving along the optimized route. Updates via WebSocket.
            </p>
            {isSimulating ? (
              <button onClick={stopSimulation} className="btn-danger w-full justify-center">
                <Activity className="w-4 h-4" /> Stop Simulation
              </button>
            ) : (
              <button
                onClick={startSimulation}
                disabled={!selectedResult}
                className="btn-primary w-full justify-center"
              >
                <Navigation className="w-4 h-4" /> Start Simulation
              </button>
            )}
          </div>

          {/* Recent routes */}
          {!isLoading && routes.length > 0 && (
            <div>
              <p className="text-xs font-medium text-dark-400 mb-2">Recent Optimizations</p>
              <div className="space-y-1.5">
                {(routes as any[]).slice(0, 5).map((r: any) => (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRouteId(r.id)}
                    className={clsx(
                      'p-3 rounded-xl cursor-pointer border transition-all text-xs',
                      selectedRouteId === r.id
                        ? 'bg-primary-600/20 border-primary-500/40 text-primary-300'
                        : 'bg-dark-800/60 border-dark-700/50 text-slate-400 hover:border-dark-600'
                    )}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-bold">{r.id.slice(-8)}</span>
                      <span className={clsx('badge text-[9px]',
                        r.status === 'COMPLETED' ? 'badge-success' : 'badge-warning'
                      )}>
                        {r.status}
                      </span>
                    </div>
                    <div className="flex gap-3 text-[10px] text-dark-500">
                      <span>{r.selectedOrders} stops</span>
                      <span>{r.totalDistanceKm?.toFixed(1)}km</span>
                      <span className="text-emerald-400">₹{r.estimatedProfit?.toFixed(0)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default LiveTracking
