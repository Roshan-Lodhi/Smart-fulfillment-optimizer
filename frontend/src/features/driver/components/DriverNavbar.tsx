import React from 'react'
import { Menu, Bell, Power } from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import clsx from 'clsx'
import ApiModeBadge from '../../../components/common/ApiModeBadge'

interface DriverNavbarProps {
  onMenuToggle: () => void
  isOnline: boolean
  onStatusToggle: () => void
}

const DriverNavbar: React.FC<DriverNavbarProps> = ({ onMenuToggle, isOnline, onStatusToggle }) => {
  const { user } = useAuth()

  return (
    <header className="h-16 bg-dark-800/80 backdrop-blur-md border-b border-dark-700/60 flex items-center justify-between px-4 sm:px-6 flex-shrink-0 sticky top-0 z-30 shadow-md">
      {/* Left */}
      <div className="flex items-center gap-3">
        {/* Hamburger – mobile only */}
        <button
          id="driver-mobile-menu-btn"
          onClick={onMenuToggle}
          className="lg:hidden p-2 rounded-xl text-slate-400 hover:bg-dark-700 hover:text-slate-100 transition-colors"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h2 className="text-base font-bold text-slate-100 leading-tight">SFO Driver</h2>
          <p className="text-[11px] text-slate-400 font-medium hidden sm:block">Smart Fulfillment Optimizer</p>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2 sm:gap-3">
        <ApiModeBadge tone="dark" />

        {/* Online / Offline toggle */}
        <button
          id="driver-status-toggle"
          onClick={onStatusToggle}
          className={clsx(
            'flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-300 border',
            isOnline
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/25'
              : 'bg-slate-700/60 border-slate-600/40 text-slate-400 hover:bg-slate-700'
          )}
          aria-label="Toggle online status"
        >
          {/* Toggle switch pill */}
          <span
            className={clsx(
              'relative inline-block w-8 h-4 rounded-full transition-colors duration-300',
              isOnline ? 'bg-emerald-500' : 'bg-dark-600'
            )}
          >
            <span
              className={clsx(
                'absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform duration-300',
                isOnline && 'translate-x-4'
              )}
            />
          </span>
          <span className="hidden sm:inline">{isOnline ? 'Online' : 'Offline'}</span>
          <Power className="w-3.5 h-3.5" />
        </button>

        {/* Notifications */}
        <button
          id="driver-notifications-btn"
          className="relative p-2 rounded-xl text-slate-400 hover:bg-dark-700 hover:text-slate-100 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-dark-800" />
        </button>

        {/* Avatar */}
        <div className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl hover:bg-dark-700 transition-colors cursor-pointer">
          <div className="w-8 h-8 bg-gradient-to-br from-sky-500 to-cyan-600 rounded-lg flex items-center justify-center text-white font-bold text-sm shadow-sm flex-shrink-0">
            {user?.name?.charAt(0)?.toUpperCase() ?? 'D'}
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-semibold text-slate-200 leading-tight">{user?.name ?? 'Driver'}</p>
            <p className="text-[10px] text-slate-400 leading-tight">Driver</p>
          </div>
        </div>
      </div>
    </header>
  )
}

export default DriverNavbar
