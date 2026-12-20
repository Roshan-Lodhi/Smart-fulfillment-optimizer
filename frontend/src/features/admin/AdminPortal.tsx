import React, { useCallback, useState } from 'react'
import clsx from 'clsx'
import {
  AdminTabId,
  INITIAL_USERS,
  INITIAL_WAREHOUSES,
  ManagedUser,
  WarehouseHub,
} from './adminData'
import AdminSidebar from './components/AdminSidebar'
import AdminNavbar from './components/AdminNavbar'
import AdminToast, { ToastMessage } from './components/AdminToast'
import OverviewTab from './components/OverviewTab'
import UsersTab from './components/UsersTab'
import WarehousesTab from './components/WarehousesTab'
import AnalyticsTab from './components/AnalyticsTab'
import SettingsTab from './components/SettingsTab'

const AdminPortal: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const [users, setUsers] = useState<ManagedUser[]>(INITIAL_USERS)
  const [warehouses, setWarehouses] = useState<WarehouseHub[]>(INITIAL_WAREHOUSES)
  const [toast, setToast] = useState<ToastMessage | null>(null)

  const showToast = useCallback(
    (title: string, description?: string, variant: 'success' | 'info' | 'warning' = 'success') => {
      setToast({ id: Date.now(), title, description, variant })
    },
    []
  )

  const dismissToast = useCallback(() => {
    setToast(null)
  }, [])

  const handleToggleUserStatus = useCallback(
    (userId: string) => {
      setUsers(prev =>
        prev.map(user => {
          if (user.id !== userId) return user
          const nextStatus = user.status === 'Active' ? 'Suspended' : 'Active'
          showToast(
            `User ${nextStatus}`,
            `${user.name} (${user.email}) is now ${nextStatus}.`,
            nextStatus === 'Active' ? 'success' : 'warning'
          )
          return { ...user, status: nextStatus }
        })
      )
    },
    [showToast]
  )

  const handleAddUser = useCallback(
    (newUser: Omit<ManagedUser, 'id' | 'joinedAt'>) => {
      const created: ManagedUser = {
        ...newUser,
        id: `usr_${Date.now()}`,
        joinedAt: new Date().toISOString().slice(0, 10),
      }
      setUsers(prev => [created, ...prev])
      showToast(
        'User Added',
        `${created.name} has been added as ${created.role.replace('_', ' ')}.`,
        'success'
      )
    },
    [showToast]
  )

  const handleAddWarehouse = useCallback(
    (newHub: Omit<WarehouseHub, 'id'>) => {
      const created: WarehouseHub = {
        ...newHub,
        id: `wh_${Date.now()}`,
      }
      setWarehouses(prev => [...prev, created])
      showToast(
        'Warehouse Registered',
        `${created.name} (${created.code}) is now active in the regional network.`,
        'success'
      )
    },
    [showToast]
  )

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(prev => !prev)}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        userCount={users.length}
        warehouseCount={warehouses.length}
      />

      <div
        className={clsx(
          'min-h-screen flex flex-col transition-all duration-300',
          sidebarCollapsed ? 'lg:ml-[76px]' : 'lg:ml-64'
        )}
      >
        <AdminNavbar
          activeTab={activeTab}
          onMobileMenuToggle={() => setMobileSidebarOpen(prev => !prev)}
          onNavigateTab={setActiveTab}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewTab users={users} warehouses={warehouses} />
          )}

          {activeTab === 'users' && (
            <UsersTab
              users={users}
              onToggleStatus={handleToggleUserStatus}
              onAddUser={handleAddUser}
            />
          )}

          {activeTab === 'warehouses' && (
            <WarehousesTab
              warehouses={warehouses}
              onAddWarehouse={handleAddWarehouse}
            />
          )}

          {activeTab === 'analytics' && <AnalyticsTab onShowToast={showToast} />}

          {activeTab === 'settings' && <SettingsTab onShowToast={showToast} />}
        </main>
      </div>

      <AdminToast toast={toast} onDismiss={dismissToast} />
    </div>
  )
}

export default AdminPortal
