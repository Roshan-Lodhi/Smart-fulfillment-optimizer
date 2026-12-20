import React, { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Bell, Moon, Sun, Search, User, ChevronRight } from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import { motion, AnimatePresence } from 'framer-motion'

const breadcrumbMap: Record<string, string> = {
  '/': 'Dashboard',
  '/map': 'Live Map',
  '/orders': 'Orders',
  '/optimize': 'Optimize Route',
  '/routes': 'Routes',
  '/vehicles': 'Vehicles',
  '/drivers': 'Drivers',
  '/tracking': 'Live Tracking',
  '/warehouses': 'Warehouses',
  '/analytics': 'Analytics',
  '/reports': 'Reports',
  '/notifications': 'Notifications',
  '/settings': 'Settings',
}

export const Navbar: React.FC = () => {
  const { theme, toggleTheme } = useAppStore()
  const location = useLocation()
  const [showNotifications, setShowNotifications] = useState(false)

  const breadcrumb = breadcrumbMap[location.pathname] || 'SFO'

  const notifications = [
    { id: 1, type: 'success', title: 'Route Optimized', desc: 'Mumbai warehouse — 18 orders selected', time: '2m ago' },
    { id: 2, type: 'warning', title: 'Low Stock Alert', desc: 'Vehicle KA-01-AB-1234 needs refueling', time: '15m ago' },
    { id: 3, type: 'info', title: 'Order Upload', desc: '45 orders uploaded via CSV', time: '1h ago' },
  ]

  return (
    <header className="flex items-center justify-between px-6 py-3.5 border-b border-dark-700/50 bg-dark-900/95 backdrop-blur-sm sticky top-0 z-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-dark-500">SFO</span>
        <ChevronRight className="w-3.5 h-3.5 text-dark-600" />
        <span className="font-semibold text-slate-200">{breadcrumb}</span>
      </div>

      {/* Center — search */}
      <div className="hidden md:flex items-center gap-2 px-3.5 py-2 bg-dark-800/80 border border-dark-700 rounded-xl w-72 group focus-within:border-primary-500/50 transition-all">
        <Search className="w-4 h-4 text-dark-500 group-focus-within:text-primary-400 transition-colors" />
        <input
          type="text"
          placeholder="Search orders, drivers, routes..."
          className="bg-transparent text-sm text-slate-300 placeholder-dark-500 outline-none w-full"
        />
        <kbd className="hidden lg:inline text-[10px] text-dark-600 bg-dark-700 px-1.5 py-0.5 rounded border border-dark-600">⌘K</kbd>
      </div>

      {/* Right actions */}
      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-dark-400 hover:text-slate-200 hover:bg-dark-800 transition-all"
          title="Toggle theme"
        >
          {theme === 'dark'
            ? <Sun className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
            : <Moon className="w-4.5 h-4.5" style={{ width: 18, height: 18 }} />
          }
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-dark-400 hover:text-slate-200 hover:bg-dark-800 transition-all relative"
          >
            <Bell style={{ width: 18, height: 18 }} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary-500 rounded-full border-2 border-dark-900" />
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-12 w-80 glass-card shadow-2xl border border-dark-700/80 overflow-hidden"
              >
                <div className="p-3.5 border-b border-dark-700/50 flex items-center justify-between">
                  <p className="text-sm font-semibold text-slate-200">Notifications</p>
                  <span className="badge badge-info">{notifications.length} new</span>
                </div>
                <div className="divide-y divide-dark-700/30">
                  {notifications.map((n) => (
                    <div key={n.id} className="p-3.5 hover:bg-dark-700/30 cursor-pointer transition-colors">
                      <div className="flex items-start gap-3">
                        <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${
                          n.type === 'success' ? 'bg-emerald-400' :
                          n.type === 'warning' ? 'bg-amber-400' : 'bg-blue-400'
                        }`} />
                        <div>
                          <p className="text-sm font-medium text-slate-200">{n.title}</p>
                          <p className="text-xs text-dark-400 mt-0.5">{n.desc}</p>
                          <p className="text-[10px] text-dark-500 mt-1">{n.time}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-3 text-center">
                  <button className="text-xs text-primary-400 hover:text-primary-300">View all notifications</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User avatar */}
        <button className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl hover:bg-dark-800 transition-all">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500 to-blue-600 flex items-center justify-center">
            <User className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="hidden lg:block text-left">
            <p className="text-xs font-semibold text-slate-200 leading-none">Admin</p>
            <p className="text-[10px] text-dark-500 mt-0.5">Super Admin</p>
          </div>
        </button>
      </div>
    </header>
  )
}

export default Navbar
