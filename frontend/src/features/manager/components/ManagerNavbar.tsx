import React from 'react'
import { Bell, Search, ChevronDown, Menu } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { useLocation } from 'react-router-dom'

interface ManagerNavbarProps {
  onMenuToggle: () => void
  sidebarCollapsed: boolean
}

const routeTitles: Record<string, { title: string; subtitle: string }> = {
  '/manager-dashboard':               { title: 'Dashboard',     subtitle: 'Operations overview' },
  '/manager-dashboard/orders':        { title: 'Orders',        subtitle: 'Manage and track orders' },
  '/manager-dashboard/vehicles':      { title: 'Vehicles',      subtitle: 'Fleet management' },
  '/manager-dashboard/route-planning':{ title: 'Route Planner', subtitle: 'Optimize delivery routes' },
  '/manager-dashboard/simulator':     { title: 'What-If Simulator', subtitle: 'Scenario modeling & sensitivity analysis' },
  '/manager-dashboard/settings':      { title: 'Settings',      subtitle: 'Portal configuration' },
}

const ManagerNavbar: React.FC<ManagerNavbarProps> = ({ onMenuToggle, sidebarCollapsed }) => {
  const { user } = useAuth()
  const location = useLocation()

  const pageInfo = routeTitles[location.pathname] ?? { title: 'Dashboard', subtitle: 'Warehouse Manager' }

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-6 flex-shrink-0 sticky top-0 z-30 shadow-sm">
      {/* Left: page title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h2 className="text-base font-bold text-slate-800 leading-tight">{pageInfo.title}</h2>
          <p className="text-xs text-slate-400 font-medium leading-tight hidden sm:block">{pageInfo.subtitle}</p>
        </div>
      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Search bar (desktop) */}
        <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-400 hover:bg-white hover:border-slate-300 transition-all cursor-pointer w-48">
          <Search className="w-3.5 h-3.5" />
          <span>Quick search…</span>
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 transition-colors">
          <Bell className="w-5 h-5" />
          {/* Unread badge */}
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
        </button>

        {/* Profile */}
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer group">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm flex-shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() ?? 'W'}
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-slate-700 leading-tight">
              {user?.name ?? 'Warehouse Manager'}
            </p>
            <p className="text-xs text-slate-400 leading-tight">Warehouse Manager</p>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors hidden sm:block" />
        </div>
      </div>
    </header>
  )
}

export default ManagerNavbar
