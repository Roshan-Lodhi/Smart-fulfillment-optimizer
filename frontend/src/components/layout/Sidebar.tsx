import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Map, Package, Truck, Users, Warehouse,
  BarChart3, FileText, Bell, Settings, ChevronLeft,
  ChevronRight, Zap, Route, Navigation
} from 'lucide-react'
import { useAppStore } from '../../store/useAppStore'
import clsx from 'clsx'

const navItems = [
  { group: 'MAIN', items: [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { label: 'Live Map', icon: Map, path: '/map' },
  ]},
  { group: 'OPERATIONS', items: [
    { label: 'Orders', icon: Package, path: '/orders' },
    { label: 'Optimize Route', icon: Zap, path: '/optimize' },
    { label: 'Routes', icon: Route, path: '/routes' },
  ]},
  { group: 'FLEET', items: [
    { label: 'Vehicles', icon: Truck, path: '/vehicles' },
    { label: 'Drivers', icon: Users, path: '/drivers' },
    { label: 'Live Tracking', icon: Navigation, path: '/tracking' },
  ]},
  { group: 'MANAGEMENT', items: [
    { label: 'Warehouses', icon: Warehouse, path: '/warehouses' },
    { label: 'Analytics', icon: BarChart3, path: '/analytics' },
    { label: 'Reports', icon: FileText, path: '/reports' },
    { label: 'Notifications', icon: Bell, path: '/notifications' },
  ]},
]

export const Sidebar: React.FC = () => {
  const { sidebarCollapsed, toggleSidebar } = useAppStore()
  const location = useLocation()

  return (
    <motion.aside
      animate={{ width: sidebarCollapsed ? 68 : 240 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="relative flex flex-col h-full bg-dark-900 border-r border-dark-700/50 overflow-hidden z-20"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-dark-700/50 min-h-[65px]">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-primary-500 to-blue-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary-900/40">
          <Zap className="w-4 h-4 text-white" />
        </div>
        <AnimatePresence>
          {!sidebarCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
            >
              <p className="text-sm font-bold text-slate-100 leading-none">SFO</p>
              <p className="text-[10px] text-dark-400 mt-0.5 leading-none">Fulfillment Optimizer</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
        {navItems.map((group) => (
          <div key={group.group}>
            <AnimatePresence>
              {!sidebarCollapsed && (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="px-3 mb-1.5 text-[10px] font-semibold tracking-widest text-dark-500 uppercase"
                >
                  {group.group}
                </motion.p>
              )}
            </AnimatePresence>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const isActive = location.pathname === item.path ||
                  (item.path !== '/' && location.pathname.startsWith(item.path))

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive: navActive }) =>
                      clsx(
                        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                        navActive || isActive
                          ? 'bg-primary-600/20 text-primary-400 border border-primary-500/30'
                          : 'text-dark-400 hover:text-slate-200 hover:bg-dark-800'
                      )
                    }
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <item.icon className={clsx(
                      'w-4.5 h-4.5 flex-shrink-0',
                      isActive ? 'text-primary-400' : ''
                    )} style={{ width: 18, height: 18 }} />
                    <AnimatePresence>
                      {!sidebarCollapsed && (
                        <motion.span
                          initial={{ opacity: 0, x: -5 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -5 }}
                          transition={{ duration: 0.15 }}
                        >
                          {item.label}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Settings */}
      <div className="p-2 border-t border-dark-700/50">
        <NavLink
          to="/settings"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-dark-400 hover:text-slate-200 hover:bg-dark-800 transition-all"
        >
          <Settings style={{ width: 18, height: 18 }} className="flex-shrink-0" />
          <AnimatePresence>
            {!sidebarCollapsed && (
              <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                Settings
              </motion.span>
            )}
          </AnimatePresence>
        </NavLink>
      </div>

      {/* Collapse toggle */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-dark-700 border border-dark-600 flex items-center justify-center text-dark-400 hover:text-slate-200 hover:bg-dark-600 transition-all shadow-lg z-30"
      >
        {sidebarCollapsed
          ? <ChevronRight className="w-3 h-3" />
          : <ChevronLeft className="w-3 h-3" />
        }
      </button>
    </motion.aside>
  )
}

export default Sidebar
