import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import {
  Package, Shield, Truck, User, LogOut, LayoutDashboard,
} from 'lucide-react'

interface RoleDashboardShellProps {
  role: string
  roleLabel: string
  roleColor: string
  Icon: React.ElementType
  children?: React.ReactNode
}

export const RoleDashboardShell: React.FC<RoleDashboardShellProps> = ({
  role, roleLabel, roleColor, Icon, children
}) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="w-full max-w-lg text-center">
        {/* Icon */}
        <div className={`inline-flex w-20 h-20 ${roleColor} rounded-3xl items-center justify-center mb-6 shadow-xl`}>
          <Icon className="w-10 h-10 text-white" />
        </div>

        {/* Role Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-full text-blue-700 text-xs font-bold uppercase tracking-wider mb-4">
          {role}
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-slate-900 mb-2">
          Welcome to the {roleLabel} Dashboard
        </h1>
        <p className="text-slate-500 mb-2">
          Logged in as <span className="font-semibold text-slate-700">{user?.name}</span>
        </p>
        <p className="text-sm text-slate-400 mb-8">
          {user?.email}
        </p>

        {/* Content */}
        {children && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 text-left shadow-sm">
            {children}
          </div>
        )}

        {/* Info Card */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 text-sm text-amber-700 text-left">
          <div className="flex items-start gap-2">
            <LayoutDashboard className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold mb-1">Phase 2 — Coming Soon</p>
              <p className="text-amber-600 text-xs">
                The full {roleLabel} portal with dedicated tools is being built.
                The <strong>Warehouse Manager</strong> portal is fully functional.
              </p>
            </div>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-6 py-3 bg-red-50 hover:bg-red-100 text-red-600 font-semibold border border-red-200 hover:border-red-300 rounded-xl transition-all duration-200 text-sm"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  )
}

// ─── Admin Dashboard ──────────────────────────────────────────────────────────

export const AdminDashboard: React.FC = () => (
  <RoleDashboardShell
    role="SUPER_ADMIN"
    roleLabel="Administrator"
    roleColor="bg-gradient-to-br from-violet-600 to-purple-700"
    Icon={Shield}
  >
    <h3 className="text-sm font-semibold text-slate-700 mb-3">Admin Capabilities</h3>
    <ul className="space-y-2 text-sm text-slate-600">
      {['User management & role assignment', 'System-wide analytics', 'Warehouse configuration', 'Audit logs & compliance'].map(item => (
        <li key={item} className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-violet-500 rounded-full" />
          {item}
        </li>
      ))}
    </ul>
  </RoleDashboardShell>
)

// ─── Driver Dashboard ─────────────────────────────────────────────────────────

export const DriverDashboard: React.FC = () => (
  <RoleDashboardShell
    role="DRIVER"
    roleLabel="Driver"
    roleColor="bg-gradient-to-br from-sky-500 to-cyan-600"
    Icon={Truck}
  >
    <h3 className="text-sm font-semibold text-slate-700 mb-3">Driver Features</h3>
    <ul className="space-y-2 text-sm text-slate-600">
      {['View assigned delivery route', 'Mark deliveries as completed', 'Report vehicle issues', 'View earnings & trip history'].map(item => (
        <li key={item} className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-sky-500 rounded-full" />
          {item}
        </li>
      ))}
    </ul>
  </RoleDashboardShell>
)

// ─── Customer Dashboard ───────────────────────────────────────────────────────

export const CustomerDashboard: React.FC = () => (
  <RoleDashboardShell
    role="CUSTOMER"
    roleLabel="Customer"
    roleColor="bg-gradient-to-br from-indigo-500 to-blue-600"
    Icon={User}
  >
    <h3 className="text-sm font-semibold text-slate-700 mb-3">Customer Features</h3>
    <ul className="space-y-2 text-sm text-slate-600">
      {['Track live shipment status', 'View order history', 'Raise delivery issues', 'Receive delivery notifications'].map(item => (
        <li key={item} className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
          {item}
        </li>
      ))}
    </ul>
  </RoleDashboardShell>
)
