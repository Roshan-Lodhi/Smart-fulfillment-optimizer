import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { MapPin, Clock, Settings, LogOut } from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { icon: MapPin,   label: 'My Route', to: '/driver-dashboard',          end: true  },
  { icon: Clock,    label: 'History',  to: '/driver-dashboard/history',  end: false },
  { icon: Settings, label: 'Settings', to: '/driver-dashboard/settings', end: false },
]

/**
 * Bottom navigation bar shown only on mobile (< lg breakpoint).
 * Mirrors the sidebar nav items in a thumb-friendly horizontal layout.
 */
const DriverBottomNav: React.FC = () => {
  const { logout } = useAuth()
  const navigate = useNavigate()

  return (
    <nav
      id="driver-bottom-nav"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-dark-800/95 backdrop-blur-md border-t border-dark-700/60 shadow-2xl"
    >
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map(({ icon: Icon, label, to, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              clsx(
                'flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl text-[10px] font-semibold transition-all duration-200 min-w-0',
                isActive
                  ? 'text-sky-400'
                  : 'text-slate-500 hover:text-slate-300'
              )
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={clsx(
                    'p-1.5 rounded-xl transition-all duration-200',
                    isActive ? 'bg-sky-600/20' : ''
                  )}
                >
                  <Icon
                    className={clsx('w-5 h-5', isActive ? 'text-sky-400' : 'text-slate-500')}
                  />
                </div>
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}

        {/* Logout shortcut */}
        <button
          id="driver-bottom-logout-btn"
          onClick={() => { logout(); navigate('/login', { replace: true }) }}
          className="flex flex-col items-center gap-1 px-4 py-1.5 rounded-xl text-[10px] font-semibold text-red-400 hover:text-red-300 transition-colors min-w-0"
        >
          <div className="p-1.5 rounded-xl">
            <LogOut className="w-5 h-5" />
          </div>
          <span>Logout</span>
        </button>
      </div>
    </nav>
  )
}

export default DriverBottomNav
