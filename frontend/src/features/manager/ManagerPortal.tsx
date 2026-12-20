import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import ManagerSidebar from './components/ManagerSidebar'
import ManagerNavbar from './components/ManagerNavbar'
import clsx from 'clsx'

const ManagerPortal: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  return (
    <div className="min-h-screen bg-slate-100 font-sans">
      {/* Mobile overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/60 z-30 lg:hidden backdrop-blur-sm"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={clsx(
        'lg:block',
        mobileSidebarOpen ? 'block' : 'hidden'
      )}>
        <ManagerSidebar
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(prev => !prev)}
        />
      </div>

      {/* Main area */}
      <div
        className={clsx(
          'transition-all duration-300 min-h-screen flex flex-col',
          sidebarCollapsed ? 'lg:ml-[68px]' : 'lg:ml-60'
        )}
      >
        <ManagerNavbar
          onMenuToggle={() => setMobileSidebarOpen(prev => !prev)}
          sidebarCollapsed={sidebarCollapsed}
        />

        <main className="flex-1 p-4 sm:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default ManagerPortal
