import React, { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  Package, User, HelpCircle, LogOut, ChevronDown, Bell,
  Menu, X, Zap, MapPin, Phone, Mail, Clock,
  Settings, Bookmark, CheckCircle2,
} from 'lucide-react'
import CustomerDashboardPage from './pages/CustomerDashboardPage'
import ApiModeBadge from '../../components/common/ApiModeBadge'

// ─── Types ────────────────────────────────────────────────────────────────────

interface Notification {
  id: string
  icon: string
  title: string
  body: string
  time: string
  read: boolean
}

// ─── Mock Notifications ───────────────────────────────────────────────────────

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: 'notif-1',
    icon: '🚚',
    title: 'Out for Delivery',
    body: 'Your package SFO-2024-TRK-8842 is out for delivery. ETA: 3:45 PM.',
    time: '12:15 PM',
    read: false,
  },
  {
    id: 'notif-2',
    icon: '🔐',
    title: 'OTP Generated',
    body: 'OTP for your order #8842 is 4821. Valid for 10 minutes. Do not share.',
    time: '12:10 PM',
    read: false,
  },
  {
    id: 'notif-3',
    icon: '✅',
    title: 'Order Confirmed',
    body: 'Your order SFO-2024-TRK-8842 has been confirmed and is being processed.',
    time: '9:00 AM',
    read: true,
  },
]

// ─── Support Modal ────────────────────────────────────────────────────────────

const SupportModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      onClick={onClose}
    >

      {/* Panel */}
      <div className="relative z-[10000] bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <HelpCircle className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 id="support-modal-title" className="text-lg font-bold text-white">Support Center</h2>
                <p className="text-indigo-200 text-xs mt-0.5">We're here to help — 24 / 7</p>
              </div>
            </div>
            <button
              id="support-modal-close"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/20 text-white/70 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {/* Email */}
          <div className="flex items-center gap-4 p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Email Support</p>
              <p className="text-sm font-bold text-indigo-700 mt-0.5">support@sfo.com</p>
              <p className="text-xs text-slate-400 mt-0.5">Response within 2 hours</p>
            </div>
          </div>

          {/* Phone */}
          <div className="flex items-center gap-4 p-4 bg-emerald-50 border border-emerald-100 rounded-xl">
            <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Phone className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Toll-Free</p>
              <p className="text-sm font-bold text-emerald-700 mt-0.5">1800-123-4567</p>
              <p className="text-xs text-slate-400 mt-0.5">Available 9 AM – 9 PM, Mon–Sat</p>
            </div>
          </div>

          {/* Hours */}
          <div className="flex items-center gap-4 p-4 bg-amber-50 border border-amber-100 rounded-xl">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Clock className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Live Chat</p>
              <p className="text-sm font-bold text-amber-700 mt-0.5">Chat with us on the app</p>
              <p className="text-xs text-slate-400 mt-0.5">Avg wait: &lt; 3 minutes</p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-6">
          <button
            id="support-modal-close-btn"
            onClick={onClose}
            className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold rounded-xl transition-all duration-200 active:scale-95 shadow-lg shadow-indigo-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

// ─── Notifications Dropdown ───────────────────────────────────────────────────

const NotificationsDropdown: React.FC = () => {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS)
  const ref = useRef<HTMLDivElement>(null)

  const unreadCount = notifications.filter(n => !n.read).length

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  const markRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  }

  return (
    <div className="relative" ref={ref}>
      <button
        id="customer-notifications-btn"
        onClick={() => setOpen(prev => !prev)}
        className="relative p-2.5 rounded-xl hover:bg-white/10 text-white/60 hover:text-white transition-all duration-200"
        aria-label="Notifications"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-indigo-400 rounded-full flex items-center justify-center text-[9px] font-bold text-white ring-2 ring-dark-900">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-slate-100 rounded-2xl shadow-2xl shadow-black/15 overflow-hidden z-[6000]">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-500" />
              <span className="text-sm font-bold text-slate-800">Notifications</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-700 text-xs font-bold rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="divide-y divide-slate-50 max-h-72 overflow-y-auto">
            {notifications.map(notif => (
              <button
                key={notif.id}
                onClick={() => markRead(notif.id)}
                className={`w-full text-left px-4 py-3.5 hover:bg-slate-50 transition-colors flex gap-3 ${
                  !notif.read ? 'bg-indigo-50/60' : ''
                }`}
              >
                <span className="text-xl flex-shrink-0 mt-0.5">{notif.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className={`text-sm font-semibold truncate ${!notif.read ? 'text-slate-900' : 'text-slate-700'}`}>
                      {notif.title}
                    </p>
                    <span className="text-xs text-slate-400 flex-shrink-0">{notif.time}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{notif.body}</p>
                </div>
                {!notif.read && (
                  <div className="w-2 h-2 bg-indigo-500 rounded-full flex-shrink-0 mt-1.5" />
                )}
              </button>
            ))}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 border-t border-slate-100 bg-slate-50">
            <button className="w-full text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition-colors text-center">
              View all notifications →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Profile Dropdown ─────────────────────────────────────────────────────────

const ProfileDropdown: React.FC = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Auto-dismiss toast
  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 2500)
      return () => clearTimeout(t)
    }
  }, [toast])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const handleAccountSettings = () => {
    setOpen(false)
    setToast('Account Settings — coming soon!')
  }

  const handleSavedAddresses = () => {
    setOpen(false)
    setToast('Saved Addresses — coming soon!')
  }

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : 'U'

  return (
    <>
      {/* Inline toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[6000] flex items-center gap-2.5 bg-slate-900 text-white text-sm font-medium px-5 py-3 rounded-2xl shadow-xl animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-indigo-400 flex-shrink-0" />
          {toast}
        </div>
      )}

      <div className="relative" ref={ref}>
        <button
          id="customer-profile-btn"
          onClick={() => setOpen(prev => !prev)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-white/10 transition-all duration-200"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-indigo-500/30 ring-2 ring-white/20">
            {initials}
          </div>
          <div className="hidden sm:block text-left">
            <p className="text-sm font-semibold text-white leading-none">{user?.name ?? 'Customer'}</p>
            <p className="text-xs text-white/60 mt-0.5">{user?.email}</p>
          </div>
          <ChevronDown className={`w-4 h-4 text-white/60 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>

        {open && (
          <div
            className="absolute right-0 top-full mt-2 w-56 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl shadow-black/60 overflow-hidden z-[6000]"
            style={{ backgroundColor: '#0f172a' }}
          >
            {/* User info header */}
            <div className="p-3.5 border-b border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
                  <p className="text-xs text-white/50 truncate">{user?.email}</p>
                </div>
              </div>
            </div>

            {/* Menu items */}
            <div className="p-1.5">
              <button
                id="profile-account-settings-btn"
                onClick={handleAccountSettings}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm text-white/80 hover:text-white transition-all duration-150 group"
              >
                <Settings className="w-4 h-4 text-white/40 group-hover:text-indigo-400 transition-colors" />
                Account Settings
              </button>
              <button
                id="profile-saved-addresses-btn"
                onClick={handleSavedAddresses}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/10 text-sm text-white/80 hover:text-white transition-all duration-150 group"
              >
                <Bookmark className="w-4 h-4 text-white/40 group-hover:text-indigo-400 transition-colors" />
                Saved Addresses
              </button>
            </div>

            {/* Logout */}
            <div className="p-1.5 border-t border-white/10">
              <button
                id="customer-logout-btn"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-red-500/15 text-sm text-red-400 hover:text-red-300 transition-all duration-150"
              >
                <LogOut className="w-4 h-4" />
                Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  )
}

// ─── Top Navbar ───────────────────────────────────────────────────────────────

interface CustomerNavbarProps {
  mobileMenuOpen: boolean
  onMobileToggle: () => void
  onSupportOpen: () => void
  onScrollToOrders: () => void
}

const CustomerNavbar: React.FC<CustomerNavbarProps> = ({
  mobileMenuOpen, onMobileToggle, onSupportOpen, onScrollToOrders,
}) => {
  const [activeNav, setActiveNav] = useState<'orders' | 'support'>('orders')

  const handleMyOrders = () => {
    setActiveNav('orders')
    onScrollToOrders()
  }

  const handleSupport = () => {
    setActiveNav('support')
    onSupportOpen()
  }

  return (
    <header className="sticky top-0 z-[5000] w-full">
      {/* Glass background */}
      <div className="absolute inset-0 bg-gradient-to-r from-indigo-900/95 via-slate-900/95 to-violet-900/95 backdrop-blur-xl border-b border-white/10" />

      <div className="relative flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        {/* Left: Logo + Nav */}
        <div className="flex items-center gap-6">
          {/* Mobile menu toggle */}
          <button
            id="customer-mobile-menu-btn"
            className="lg:hidden p-2 rounded-xl hover:bg-white/10 text-white/70 hover:text-white transition-all"
            onClick={onMobileToggle}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/40">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:block">
              <span className="font-bold text-white text-sm tracking-tight">SFO</span>
              <span className="text-white/40 text-xs ml-1.5">Customer Portal</span>
            </div>
          </div>

          {/* Desktop nav links */}
          <nav className="hidden lg:flex items-center gap-1">
            <button
              id="nav-my-orders"
              onClick={handleMyOrders}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                activeNav === 'orders'
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <Package className="w-4 h-4" />
              My Orders
            </button>
            <button
              id="nav-support"
              onClick={handleSupport}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                activeNav === 'support'
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-white/60 hover:text-white hover:bg-white/10'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              Support
            </button>
          </nav>
        </div>

        {/* Right: Notifications + Profile */}
        <div className="flex items-center gap-2">
          <ApiModeBadge tone="dark" />
          <NotificationsDropdown />
          <ProfileDropdown />
        </div>
      </div>

      {/* Mobile Nav Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden relative bg-dark-900/98 backdrop-blur-xl border-t border-white/10 px-4 py-3 flex gap-2">
          <button
            onClick={() => { handleMyOrders(); onMobileToggle() }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/10 text-white text-sm font-medium"
          >
            <Package className="w-4 h-4" /> My Orders
          </button>
          <button
            onClick={() => { handleSupport(); onMobileToggle() }}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl hover:bg-white/10 text-white/60 hover:text-white text-sm font-medium transition-all"
          >
            <HelpCircle className="w-4 h-4" /> Support
          </button>
        </div>
      )}
    </header>
  )
}

// ─── Greeting Banner ──────────────────────────────────────────────────────────

const GreetingBanner: React.FC<{ activeCount: number; pastCount: number }> = ({
  activeCount,
  pastCount,
}) => {
  const { user } = useAuth()
  const firstName = user?.name?.split(' ')[0] ?? 'there'

  const getGreeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 17) return 'Good afternoon'
    return 'Good evening'
  }

  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 rounded-2xl p-6 sm:p-8 shadow-xl shadow-indigo-500/20">
      <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/4 blur-2xl" />
      <div className="absolute bottom-0 left-20 w-32 h-32 bg-violet-400/20 rounded-full translate-y-1/2 blur-xl" />
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-indigo-200 text-sm font-medium mb-1">{getGreeting()} 👋</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-white">
            Hello, <span className="text-indigo-100">{firstName}!</span>
          </h1>
          <p className="text-indigo-200/80 text-sm mt-1.5">Track your deliveries and manage your orders below.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/20 text-center min-w-[80px]">
            <p className="text-2xl font-bold text-white">{activeCount}</p>
            <p className="text-indigo-200 text-xs mt-0.5">Active</p>
          </div>
          <div className="bg-white/15 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/20 text-center min-w-[80px]">
            <p className="text-2xl font-bold text-white">{pastCount}</p>
            <p className="text-indigo-200 text-xs mt-0.5">Past Orders</p>
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Customer Portal Root ─────────────────────────────────────────────────────

const CustomerPortal: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const [orderCounts, setOrderCounts] = useState({ active: 1, past: 6 })

  // Smooth-scroll to the active order section
  const scrollToOrders = useCallback(() => {
    const el = document.getElementById('active-order-section')
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-dark-900">
      {/* Support Modal */}
      {supportOpen && <SupportModal onClose={() => setSupportOpen(false)} />}

      <CustomerNavbar
        mobileMenuOpen={mobileMenuOpen}
        onMobileToggle={() => setMobileMenuOpen(prev => !prev)}
        onSupportOpen={() => setSupportOpen(true)}
        onScrollToOrders={scrollToOrders}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <GreetingBanner activeCount={orderCounts.active} pastCount={orderCounts.past} />
        <CustomerDashboardPage onCountsLoaded={setOrderCounts} />
      </main>
    </div>
  )
}

export default CustomerPortal
