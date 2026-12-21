import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import {
  Package,
  LayoutDashboard,
  ClipboardList,
  Truck,
  Map,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Route,
  Sliders,
} from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard',     to: '/manager-dashboard' },
  { icon: ClipboardList,  label: 'Orders',         to: '/manager-dashboard/orders' },
  { icon: Truck,          label: 'Vehicles',        to: '/manager-dashboard/vehicles' },
  { icon: Route,          label: 'Route Planning',  to: '/manager-dashboard/route-planning' },
  { icon: Sliders,        label: 'Simulator',       to: '/manager-dashboard/simulator' },
  { icon: Settings,       label: 'Settings',        to: '/manager-dashboard/settings' },
]

interface ManagerSidebarProps {
  collapsed: boolean
  onToggle: () => void
}

const ManagerSidebar: React.FC<ManagerSidebarProps> = ({ collapsed, onToggle }) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <aside
      className={clsx(
        'fixed top-0 left-0 h-full bg-slate-900 border-r border-slate-700/60 flex flex-col z-40 transition-all duration-300 shadow-xl',
        collapsed ? 'w-[68px]' : 'w-60'
      )}
    >
      {/* Logo */}
      <div className={clsx(
        'flex items-center h-16 px-4 border-b border-slate-700/60 flex-shrink-0',
        collapsed ? 'justify-center' : 'gap-3'
      )}>
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30 flex-shrink-0">
          <Package className="w-4.5 h-4.5 text-white" style={{ width: '18px', height: '18px' }} />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <span className="text-lg font-bold text-white tracking-tight">
              SFO<span className="text-blue-400">.</span>
            </span>
            <p className="text-[10px] text-slate-400 leading-none font-medium tracking-wide">FULFILLMENT OS</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {!collapsed && (
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-3">
            Navigation
          </p>
        )}

        {navItems.map(({ icon: Icon, label, to }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/manager-dashboard'}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative',
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
              )
            }
          >
            <Icon className="w-4.5 h-4.5 flex-shrink-0" style={{ width: '18px', height: '18px' }} />
            {!collapsed && <span>{label}</span>}
            {/* Tooltip when collapsed */}
            {collapsed && (
              <span className="absolute left-full ml-3 px-2 py-1 bg-slate-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-slate-700 shadow-xl">
                {label}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User & Logout */}
      <div className="p-3 border-t border-slate-700/60 space-y-1 flex-shrink-0">
        {/* User info */}
        {!collapsed && user && (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/60 mb-1">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
              {user.name.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-slate-200 truncate">{user.name}</p>
              <p className="text-[10px] text-slate-400 truncate">Warehouse Manager</p>
            </div>
          </div>
        )}

        <button
          onClick={handleLogout}
          className={clsx(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 hover:bg-red-900/30 hover:text-red-300 transition-all duration-200 group relative',
            collapsed && 'justify-center'
          )}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {!collapsed && <span>Sign Out</span>}
          {collapsed && (
            <span className="absolute left-full ml-3 px-2 py-1 bg-slate-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-slate-700 shadow-xl">
              Sign Out
            </span>
          )}
        </button>

        {/* Collapse toggle */}
        <button
          onClick={onToggle}
          className={clsx(
            'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all duration-200',
            collapsed && 'justify-center'
          )}
        >
          {collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <>
              <ChevronLeft className="w-4 h-4" />
              <span>Collapse</span>
            </>
          )}
        </button>
      </div>
    </aside>
  )
}

export default ManagerSidebar
