import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Warehouse,
  BarChart3,
  Settings,
  ShieldCheck,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import clsx from 'clsx'
import { useAuth } from '../../../context/AuthContext'
import { AdminTabId } from '../adminData'

interface NavItem {
  id: AdminTabId
  label: string
  icon: React.ElementType
  badge?: string
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'warehouses', label: 'Warehouses', icon: Warehouse },
  { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { id: 'settings', label: 'System Settings', icon: Settings },
]

interface AdminSidebarProps {
  activeTab: AdminTabId
  onSelectTab: (tab: AdminTabId) => void
  collapsed: boolean
  onToggleCollapse: () => void
  mobileOpen: boolean
  onCloseMobile: () => void
  userCount: number
  warehouseCount: number
}

const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  userCount,
  warehouseCount,
}) => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const handleTabClick = (tab: AdminTabId) => {
    onSelectTab(tab)
    onCloseMobile()
  }

  const getDynamicBadge = (id: AdminTabId): string | undefined => {
    if (id === 'users') return String(userCount)
    if (id === 'warehouses') return String(warehouseCount)
    return undefined
  }

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-[5400] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Super Admin navigation"
        className={clsx(
          'fixed top-0 left-0 h-full bg-slate-900 border-r border-slate-800 flex flex-col transition-all duration-300 shadow-2xl',
          'z-[5500] lg:z-[4500]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
          collapsed ? 'lg:w-[76px] w-64' : 'w-64'
        )}
      >
        {/* Brand Header */}
        <div
          className={clsx(
            'flex items-center h-16 px-4 border-b border-slate-800 flex-shrink-0',
            collapsed ? 'lg:justify-center justify-between' : 'justify-between'
          )}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/30 flex-shrink-0">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="text-base font-bold text-white tracking-tight block leading-tight">
                  SFO<span className="text-violet-400">.</span> Admin
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 block">
                  Command Center
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar menu"
            className="lg:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {!collapsed && (
            <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest px-3 pt-1 pb-2">
              Control Plane
            </p>
          )}

          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id
            const badge = getDynamicBadge(id)

            return (
              <button
                key={id}
                id={`admin-tab-${id}`}
                type="button"
                onClick={() => handleTabClick(id)}
                className={clsx(
                  'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative',
                  collapsed && 'lg:justify-center',
                  isActive
                    ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-600/25'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/90'
                )}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className={clsx('flex-1 text-left truncate', collapsed && 'lg:hidden')}>
                  {label}
                </span>
                {badge && (
                  <span
                    className={clsx(
                      'px-2 py-0.5 text-[11px] font-semibold rounded-full',
                      collapsed && 'lg:hidden',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-800 text-slate-300 border border-slate-700'
                    )}
                  >
                    {badge}
                  </span>
                )}

                {collapsed && (
                  <span className="hidden lg:block absolute left-full ml-3 px-2.5 py-1.5 bg-slate-800 text-white text-xs font-medium rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-slate-700 shadow-xl z-[6000]">
                    {label}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Footer: User Card + Sign Out + Collapse */}
        <div className="p-3 border-t border-slate-800 space-y-2 flex-shrink-0">
          {user && (
            <div
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-800/70 border border-slate-700/70',
                collapsed && 'lg:hidden'
              )}
            >
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                <p className="text-[11px] text-violet-300 truncate font-medium">SUPER_ADMIN</p>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className={clsx(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:text-white hover:bg-red-500/20 border border-transparent hover:border-red-500/30 transition-all duration-200',
              collapsed && 'lg:justify-center'
            )}
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            <span className={clsx(collapsed && 'lg:hidden')}>Sign Out</span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={clsx(
              'hidden lg:flex w-full items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors',
              collapsed && 'justify-center'
            )}
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span>Collapse Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  )
}

export default AdminSidebar
