import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth, UserRole, ROLE_DASHBOARD_MAP } from './AuthContext'

interface ProtectedRouteProps {
  children: React.ReactNode
  allowedRoles?: UserRole[]
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  // Show nothing while rehydrating from localStorage
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-dark-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-primary-500/30 border-t-primary-500 rounded-full animate-spin" />
          <p className="text-sm text-dark-400 font-medium">Authenticating…</p>
        </div>
      </div>
    )
  }

  // Not logged in → redirect to login, preserving intended destination
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Role-gated route: if the user's role isn't in the allowed list, redirect to their dashboard
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={ROLE_DASHBOARD_MAP[user.role]} replace />
  }

  return <>{children}</>
}

export default ProtectedRoute
