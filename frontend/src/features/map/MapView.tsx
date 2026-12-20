import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Map, Truck, TrendingUp, Clock, Activity, Zap } from 'lucide-react'
import { optimizationApi } from '../../api'
import SFOMap from '../../components/map/SFOMap'

const MapView: React.FC = () => {
  const { data: routes = [] } = useQuery({
    queryKey: ['recent-routes'],
    queryFn: optimizationApi.getRecentRoutes,
  })

  const latestRoute = routes[0] as any

  return (
    <div className="flex h-full">
      {/* Full-screen map */}
      <div className="flex-1 p-3">
        <SFOMap result={latestRoute || null} className="h-full min-h-[500px]" />
      </div>

      {/* Right mini panel */}
      <div className="w-72 border-l border-dark-700/50 p-4 space-y-4 overflow-y-auto">
        <div>
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Map className="w-4 h-4 text-primary-400" /> Live Map
          </h2>
          <p className="text-xs text-dark-400 mt-0.5">Latest optimization route</p>
        </div>

        {latestRoute ? (
          <>
            <div className="glass-card p-4 space-y-3 border border-dark-700/40">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-200">Active Route</p>
                <span className="badge badge-success text-[10px]">COMPLETED</span>
              </div>
              {[
                { label: 'Warehouse', value: latestRoute.warehouseName, icon: Map },
                { label: 'Distance', value: `${latestRoute.totalDistanceKm?.toFixed(1)}km`, icon: TrendingUp },
                { label: 'Orders', value: `${latestRoute.selectedOrders} selected`, icon: Truck },
                { label: 'Duration', value: `${latestRoute.totalDurationMinutes}min`, icon: Clock },
                { label: 'Algorithm', value: latestRoute.algorithmUsed?.replace('_', ' '), icon: Zap },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5 text-dark-400">
                    <item.icon className="w-3 h-3" />
                    {item.label}
                  </div>
                  <span className="text-slate-300 font-medium">{item.value}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="glass-card p-3 text-center border border-dark-700/40">
                <p className="text-lg font-bold text-emerald-400">
                  {latestRoute.weightUtilizationPercent?.toFixed(0)}%
                </p>
                <p className="text-[10px] text-dark-500">Weight Util</p>
              </div>
              <div className="glass-card p-3 text-center border border-dark-700/40">
                <p className="text-lg font-bold text-blue-400">
                  {latestRoute.volumeUtilizationPercent?.toFixed(0)}%
                </p>
                <p className="text-[10px] text-dark-500">Volume Util</p>
              </div>
              <div className="glass-card p-3 text-center border border-dark-700/40 col-span-2">
                <p className="text-lg font-bold text-amber-400">
                  ₹{latestRoute.estimatedProfit?.toFixed(0)}
                </p>
                <p className="text-[10px] text-dark-500">Est. Profit</p>
              </div>
            </div>
          </>
        ) : (
          <div className="text-center py-8 text-dark-500">
            <Map className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No routes yet</p>
            <p className="text-xs mt-1">Run optimization to see routes on map</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default MapView
