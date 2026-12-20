import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import DriverSidebar from './components/DriverSidebar'
import DriverNavbar from './components/DriverNavbar'
import DriverBottomNav from './components/DriverBottomNav'
import clsx from 'clsx'

const DriverPortal: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [isOnline, setIsOnline] = useState(true)

  return (
    <div className="min-h-screen bg-dark-900 font-sans">
      {/* ── Mobile sidebar overlay ──────────────────────────────────────────── */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-dark-950/70 z-30 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* ── Sidebar (desktop persistent + mobile drawer) ────────────────────── */}
      <div
        className={clsx(
          'fixed top-0 left-0 h-full z-40 transition-transform duration-300',
          // desktop: always visible
          'lg:translate-x-0',
          // mobile: slide in/out
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <DriverSidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(prev => !prev)}
        />
      </div>

      {/* ── Main content area ───────────────────────────────────────────────── */}
      <div
        className={clsx(
          'flex flex-col min-h-screen transition-all duration-300',
          // push right on desktop based on sidebar width
          sidebarCollapsed ? 'lg:ml-[68px]' : 'lg:ml-60'
        )}
      >
        {/* Top navbar */}
        <DriverNavbar
          onMenuToggle={() => setMobileSidebarOpen(prev => !prev)}
          isOnline={isOnline}
          onStatusToggle={() => setIsOnline(prev => !prev)}
        />

        {/* Page content */}
        <main className="flex-1 overflow-auto pb-20 lg:pb-0">
          <Outlet />
        </main>
      </div>

      {/* ── Mobile bottom navigation ─────────────────────────────────────────── */}
      <DriverBottomNav />
    </div>
  )
}

export default DriverPortal
