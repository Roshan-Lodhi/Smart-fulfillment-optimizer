import React, { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  Menu,
  LogOut,
  Settings,
  ShieldCheck,
  CheckCheck,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react'
import { useAuth } from '../../../context/AuthContext'
import { AdminNotification, AdminTabId, INITIAL_NOTIFICATIONS } from '../adminData'
import ApiModeBadge from '../../../components/common/ApiModeBadge'

interface AdminNavbarProps {
  activeTab: AdminTabId
  onMobileMenuToggle: () => void
  onNavigateTab: (tab: AdminTabId) => void
}

const TAB_SUBTITLES: Record<AdminTabId, string> = {
  overview: 'Global Command Center & Live Telemetry',
  users: 'User Directory, Roles & Access Control',
  warehouses: 'Regional Fulfillment Hubs & Fleet Allocation',
  analytics: 'Optimization Savings & Executive Reporting',
  settings: 'Solver Engine & Global Platform Controls',
}

const AdminNavbar: React.FC<AdminNavbarProps> = ({
  activeTab,
  onMobileMenuToggle,
  onNavigateTab,
}) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [notifications, setNotifications] = useState<AdminNotification[]>(INITIAL_NOTIFICATIONS)

  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  const unreadCount = notifications.filter(n => n.unread).length

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })))
  }

  const handleMarkSingleRead = (id: string) => {
    setNotifications(prev =>
      prev.map(n => (n.id === id ? { ...n, unread: false } : n))
    )
  }

  const handleSignOut = () => {
    setProfileOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const initials =
    user?.name
      ?.split(' ')
      .map(part => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'SA'

  const renderNotifIcon = (type: AdminNotification['type']) => {
    if (type === 'alert') return <AlertTriangle className="w-4 h-4 text-amber-400" />
    if (type === 'success') return <CheckCircle2 className="w-4 h-4 text-emerald-400" />
    return <Info className="w-4 h-4 text-sky-400" />
  }

  return (
    <header className="sticky top-0 z-[5000] h-16 bg-slate-900/95 backdrop-blur-xl border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between flex-shrink-0 shadow-lg shadow-black/20">
      {/* Left: Hamburger + Console Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          id="admin-mobile-menu-btn"
          type="button"
          onClick={onMobileMenuToggle}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-xl text-slate-200 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
              Super Admin Console
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-xs text-slate-300 truncate hidden sm:block">
            {TAB_SUBTITLES[activeTab]}
          </p>
        </div>
      </div>

      {/* Right: Notification Bell & Profile Dropdown */}
      <div className="flex items-center gap-2 sm:gap-3">
        <ApiModeBadge tone="dark" />

        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            id="admin-notif-btn"
            type="button"
            onClick={() => {
              setNotifOpen(prev => !prev)
              setProfileOpen(false)
            }}
            aria-label="Toggle notifications"
            className="relative p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-700/80 transition-colors"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-violet-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-slate-900">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              id="admin-notif-dropdown"
              className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden z-[6000] animate-fade-in"
            >
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-800/60">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">System Alerts</span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-violet-500/20 text-violet-300 border border-violet-500/30">
                      {unreadCount} new
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-violet-300 hover:text-violet-200 transition-colors"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-800 max-h-80 overflow-y-auto">
                {notifications.map(notif => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleMarkSingleRead(notif.id)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-800/70 transition-colors ${
                      notif.unread ? 'bg-violet-500/5' : ''
                    }`}
                  >
                    <div className="mt-0.5 p-1.5 rounded-lg bg-slate-800 border border-slate-700 flex-shrink-0">
                      {renderNotifIcon(notif.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-white truncate">
                          {notif.title}
                        </p>
                        {notif.unread && (
                          <span className="w-2 h-2 rounded-full bg-violet-400 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                        {notif.description}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1">{notif.time}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            id="admin-profile-btn"
            type="button"
            onClick={() => {
              setProfileOpen(prev => !prev)
              setNotifOpen(false)
            }}
            aria-label="Open profile menu"
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-md">
              {initials}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-semibold text-white leading-tight">
                {user?.name ?? 'Super Admin'}
              </p>
              <p className="text-[11px] text-slate-300 leading-tight">
                {user?.email ?? 'admin@sfo.com'}
              </p>
            </div>
            <ChevronDown
              className={`w-4 h-4 text-slate-300 transition-transform duration-200 ${
                profileOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {profileOpen && (
            <div
              id="admin-profile-dropdown"
              className="absolute right-0 top-full mt-2 w-60 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden z-[6000] animate-fade-in"
            >
              <div className="p-3.5 border-b border-slate-800 bg-slate-800/50">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {user?.name ?? 'Super Admin'}
                    </p>
                    <p className="text-xs text-slate-300 truncate">
                      {user?.email ?? 'admin@sfo.com'}
                    </p>
                  </div>
                </div>
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-500/30 text-[11px] font-semibold text-violet-300">
                  <ShieldCheck className="w-3 h-3" />
                  SUPER_ADMIN
                </div>
              </div>

              <div className="p-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigateTab('settings')
                    setProfileOpen(false)
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-200 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  System Settings
                </button>
              </div>

              <div className="p-1.5 border-t border-slate-800">
                <button
                  id="admin-signout-btn"
                  type="button"
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-red-300 hover:text-white hover:bg-red-500/20 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

export default AdminNavbar
