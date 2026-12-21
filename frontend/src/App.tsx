import React, { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './context/ProtectedRoute'
import { useAppStore } from './store/useAppStore'

// ─── Public Pages ─────────────────────────────────────────────────────────────
const LandingPage = lazy(() => import('./features/public/LandingPage'))
const Login       = lazy(() => import('./features/auth/Login'))
const Register    = lazy(() => import('./features/auth/Register'))

// ─── Super Admin Portal ─────────────────────────────────────────────────────
const AdminDashboardLazy    = lazy(() => import('./features/admin/AdminPortal'))

// ─── Customer Portal (Phase 4) ────────────────────────────────────────────────
const CustomerDashboardLazy = lazy(() => import('./features/customer/CustomerPortal'))

// ─── Driver Portal (Phase 3) ──────────────────────────────────────────────────
const DriverPortal       = lazy(() => import('./features/driver/DriverPortal'))
const DriverRoutePage    = lazy(() => import('./features/driver/pages/DriverRoutePage'))
const DriverHistoryPage  = lazy(() => import('./features/driver/pages/DriverHistoryPage'))
const DriverSettingsPage = lazy(() => import('./features/driver/pages/DriverSettingsPage'))

// ─── Manager Portal (Phase 2) ─────────────────────────────────────────────────
const ManagerPortal    = lazy(() => import('./features/manager/ManagerPortal'))
const ManagerOverview  = lazy(() => import('./features/manager/pages/ManagerOverview'))
const OrdersPage       = lazy(() => import('./features/manager/pages/OrdersPage'))
const VehiclesPage     = lazy(() => import('./features/manager/pages/VehiclesPage'))
const RoutePlannerPage = lazy(() => import('./features/manager/pages/RoutePlannerPage'))
const SimulationPage   = lazy(() => import('./features/manager/pages/SimulationPage'))
const SettingsPage     = lazy(() => import('./features/manager/pages/SettingsPage'))

// ─── Legacy Internal App (behind MainLayout) ──────────────────────────────────
const MainLayout   = lazy(() => import('./components/layout/MainLayout'))
const Dashboard    = lazy(() => import('./features/dashboard/Dashboard'))
const MapView      = lazy(() => import('./features/map/MapView'))
const OrderUpload  = lazy(() => import('./features/orders/OrderUpload'))
const Optimization = lazy(() => import('./features/optimization/OptimizationPanel'))
const LiveTracking = lazy(() => import('./features/tracking/LiveTracking'))

// ─── Shared Loaders & Placeholders ───────────────────────────────────────────

const PageLoader: React.FC = () => (
  <div className="flex items-center justify-center min-h-screen bg-slate-50">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      <p className="text-sm text-slate-400 font-medium">Loading…</p>
    </div>
  </div>
)

const Placeholder: React.FC<{ title: string }> = ({ title }) => (
  <div className="flex items-center justify-center h-full">
    <div className="text-center glass-card p-8 max-w-md">
      <div className="w-16 h-16 rounded-2xl bg-primary-600/20 flex items-center justify-center mx-auto mb-4">
        <span className="text-3xl">🚧</span>
      </div>
      <h2 className="text-xl font-bold text-slate-100 mb-2">{title}</h2>
      <p className="text-sm text-dark-400">This module is part of the full enterprise build.</p>
    </div>
  </div>
)

// ─── Root App ─────────────────────────────────────────────────────────────────

function App() {
  const { theme } = useAppStore()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* ── Public Routes ────────────────────────────────────── */}
            <Route path="/"         element={<LandingPage />} />
            <Route path="/login"    element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* ── Super Admin Dashboard ────────────────────────────── */}
            <Route
              path="/admin-dashboard"
              element={
                <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                  <AdminDashboardLazy />
                </ProtectedRoute>
              }
            />

            {/* ── Driver Portal (Phase 3) ───────────────────────────────── */}
            <Route
              path="/driver-dashboard"
              element={
                <ProtectedRoute allowedRoles={['DRIVER']}>
                  <DriverPortal />
                </ProtectedRoute>
              }
            >
              <Route index              element={<DriverRoutePage />} />
              <Route path="history"     element={<DriverHistoryPage />} />
              <Route path="settings"    element={<DriverSettingsPage />} />
            </Route>

            {/* ── Customer Dashboard ───────────────────────────────── */}
            <Route
              path="/customer-dashboard"
              element={
                <ProtectedRoute allowedRoles={['CUSTOMER']}>
                  <CustomerDashboardLazy />
                </ProtectedRoute>
              }
            />

            {/* ── Warehouse Manager Portal (Phase 2) ──────────────── */}
            <Route
              path="/manager-dashboard"
              element={
                <ProtectedRoute allowedRoles={['WAREHOUSE_MANAGER']}>
                  <ManagerPortal />
                </ProtectedRoute>
              }
            >
              <Route index               element={<ManagerOverview />} />
              <Route path="orders"        element={<OrdersPage />} />
              <Route path="vehicles"      element={<VehiclesPage />} />
              <Route path="route-planning" element={<RoutePlannerPage />} />
              <Route path="simulator"     element={<SimulationPage />} />
              <Route path="settings"      element={<SettingsPage />} />
            </Route>

            {/* ── Legacy Internal Dashboard (existing features) ────── */}
            <Route
              path="/app"
              element={
                <ProtectedRoute allowedRoles={['WAREHOUSE_MANAGER', 'SUPER_ADMIN']}>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index                element={<Dashboard />} />
              <Route path="map"           element={<MapView />} />
              <Route path="orders"        element={<OrderUpload />} />
              <Route path="optimize"      element={<Optimization />} />
              <Route path="tracking"      element={<LiveTracking />} />
              <Route path="routes"        element={<Placeholder title="Routes History" />} />
              <Route path="vehicles"      element={<Placeholder title="Vehicle Management" />} />
              <Route path="drivers"       element={<Placeholder title="Driver Management" />} />
              <Route path="warehouses"    element={<Placeholder title="Warehouse Management" />} />
              <Route path="analytics"     element={<Placeholder title="Advanced Analytics" />} />
              <Route path="reports"       element={<Placeholder title="Reports & Exports" />} />
              <Route path="notifications" element={<Placeholder title="Notification Center" />} />
              <Route path="settings"      element={<Placeholder title="Settings" />} />
            </Route>

            {/* ── Catch-all ────────────────────────────────────────── */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
