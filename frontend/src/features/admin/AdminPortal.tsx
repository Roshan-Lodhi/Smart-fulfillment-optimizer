import React, { useCallback, useEffect, useState } from 'react'
import clsx from 'clsx'
import { Loader2 } from 'lucide-react'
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
import {
  BackendUser,
  BackendWarehouse,
  adminUsersApi,
  extractApiErrorMessage,
  isNetworkError,
  useApiMode,
  warehousesApi,
} from '../../services/api'

function mapBackendUser(u: BackendUser): ManagedUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    assignedHub: u.assignedHub || 'Global / All Hubs',
    status: u.status === 'SUSPENDED' ? 'Suspended' : 'Active',
    joinedAt: u.createdAt ? u.createdAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
  }
}

function mapBackendWarehouse(w: BackendWarehouse, idx: number): WarehouseHub {
  const cap = w.capacity || 40000
  const estPct = Math.min(94, Math.max(45, Math.round((cap / 55000) * 85)))
  return {
    id: w.id,
    code: `${w.city.slice(0, 3).toUpperCase()}-0${idx + 1}`,
    name: w.name,
    city: w.city,
    managerName: w.managerId || 'Rajesh Kumar',
    activeFleet: 12 + idx * 4,
    totalFleetCapacity: 16 + idx * 4,
    storageUsedPct: w.status === 'INACTIVE' ? 20 : estPct,
    status: w.status === 'INACTIVE' ? 'Maintenance' : estPct >= 88 ? 'High Load' : 'Operational',
    dailyOrders: Math.round(cap / 120),
  }
}

const AdminPortal: React.FC = () => {
  const apiMode = useApiMode()
  const [activeTab, setActiveTab] = useState<AdminTabId>('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  const [users, setUsers] = useState<ManagedUser[]>(INITIAL_USERS)
  const [warehouses, setWarehouses] = useState<WarehouseHub[]>(INITIAL_WAREHOUSES)
  const [loading, setLoading] = useState(true)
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

  useEffect(() => {
    let mounted = true
    const loadAdminData = async () => {
      try {
        const [usersRes, warehousesRes] = await Promise.all([
          adminUsersApi.list(),
          warehousesApi.list(),
        ])
        if (!mounted) return
        if (usersRes.length > 0) {
          setUsers(usersRes.map(mapBackendUser))
        }
        if (warehousesRes.length > 0) {
          setWarehouses(warehousesRes.map(mapBackendWarehouse))
        }
      } catch {
        // Keep INITIAL_USERS and INITIAL_WAREHOUSES in Demo Mode
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadAdminData()
    return () => {
      mounted = false
    }
  }, [apiMode])

  const handleToggleUserStatus = useCallback(
    async (userId: string) => {
      const target = users.find(u => u.id === userId)
      if (!target) return

      const nextStatus = target.status === 'Active' ? 'Suspended' : 'Active'
      const backendStatus = nextStatus === 'Active' ? 'ACTIVE' : 'SUSPENDED'

      try {
        const updated = await adminUsersApi.updateStatus(userId, backendStatus)
        const mapped = mapBackendUser(updated)
        setUsers(prev => prev.map(u => (u.id === userId ? mapped : u)))
        showToast(
          `User ${mapped.status}`,
          `${mapped.name} (${mapped.email}) updated in MongoDB.`,
          mapped.status === 'Active' ? 'success' : 'warning'
        )
      } catch (err) {
        if (isNetworkError(err)) {
          setUsers(prev =>
            prev.map(u => (u.id === userId ? { ...u, status: nextStatus } : u))
          )
          showToast(
            `User ${nextStatus} (Demo)`,
            `${target.name} (${target.email}) is now ${nextStatus}.`,
            nextStatus === 'Active' ? 'success' : 'warning'
          )
        } else {
          showToast('Status Update Failed', extractApiErrorMessage(err), 'warning')
        }
      }
    },
    [users, showToast]
  )

  const handleAddUser = useCallback(
    async (newUser: Omit<ManagedUser, 'id' | 'joinedAt'>) => {
      try {
        const created = await adminUsersApi.create({
          name: newUser.name,
          email: newUser.email,
          password: 'Password@123',
          role: newUser.role,
          status: newUser.status === 'Suspended' ? 'SUSPENDED' : 'ACTIVE',
          assignedHub: newUser.assignedHub,
        })
        const mapped = mapBackendUser(created)
        setUsers(prev => [mapped, ...prev])
        showToast(
          'User Created',
          `${mapped.name} saved to MongoDB (default password: Password@123).`,
          'success'
        )
      } catch (err) {
        if (isNetworkError(err)) {
          const fallback: ManagedUser = {
            ...newUser,
            id: `usr_${Date.now()}`,
            joinedAt: new Date().toISOString().slice(0, 10),
          }
          setUsers(prev => [fallback, ...prev])
          showToast(
            'User Added (Demo)',
            `${fallback.name} added as ${fallback.role.replace('_', ' ')}.`,
            'success'
          )
        } else {
          showToast('Could Not Create User', extractApiErrorMessage(err), 'warning')
        }
      }
    },
    [showToast]
  )

  const handleAddWarehouse = useCallback(
    async (newHub: Omit<WarehouseHub, 'id'>) => {
      try {
        const created = await warehousesApi.create({
          name: newHub.name,
          city: newHub.city,
          address: `${newHub.name}, ${newHub.city}`,
          latitude: 19.076,
          longitude: 72.8777,
          managerId: newHub.managerName,
          capacity: Math.max(10000, newHub.totalFleetCapacity * 2000),
          status: newHub.status === 'Maintenance' ? 'INACTIVE' : 'ACTIVE',
        })
        const mapped = mapBackendWarehouse(created, warehouses.length)
        setWarehouses(prev => [...prev, mapped])
        showToast(
          'Warehouse Registered',
          `${created.name} (${created.city}) saved to MongoDB.`,
          'success'
        )
      } catch (err) {
        if (isNetworkError(err)) {
          const fallback: WarehouseHub = {
            ...newHub,
            id: `wh_${Date.now()}`,
          }
          setWarehouses(prev => [...prev, fallback])
          showToast(
            'Warehouse Registered (Demo)',
            `${fallback.name} (${fallback.code}) added to the regional network.`,
            'success'
          )
        } else {
          showToast('Warehouse Creation Failed', extractApiErrorMessage(err), 'warning')
        }
      }
    },
    [warehouses.length, showToast]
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
          {loading && (
            <div className="mb-4 px-4 py-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2.5 text-xs text-slate-300">
              <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
              Syncing users and regional warehouses…
            </div>
          )}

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
