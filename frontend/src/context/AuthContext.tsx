import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AUTH_USER_KEY,
  ApiMode,
  authApi,
  checkBackendHealth,
  clearAuthSession,
  extractApiErrorMessage,
  getAccessToken,
  isDemoToken,
  isNetworkError,
  setApiMode,
  setAuthTokens,
  useApiMode,
} from '../services/api'

// ─── Types ────────────────────────────────────────────────────────────────────

export type UserRole = 'SUPER_ADMIN' | 'WAREHOUSE_MANAGER' | 'DRIVER' | 'CUSTOMER'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  status?: 'ACTIVE' | 'SUSPENDED'
  assignedHub?: string
  avatar?: string
}

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  apiMode: ApiMode
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (
    name: string,
    email: string,
    password: string,
    role: UserRole
  ) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  getRoleDashboard: (role: UserRole) => string
}

// ─── Offline Demo Fallback Users ──────────────────────────────────────────────

const DEMO_USERS: Array<AuthUser & { passwords: string[] }> = [
  {
    id: 'usr_001',
    name: 'Super Admin',
    email: 'admin@sfo.com',
    passwords: ['Password@123', 'admin123'],
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
    assignedHub: 'Global / All Hubs',
  },
  {
    id: 'usr_002',
    name: 'Rajesh Kumar',
    email: 'manager@sfo.com',
    passwords: ['Password@123', 'manager123'],
    role: 'WAREHOUSE_MANAGER',
    status: 'ACTIVE',
    assignedHub: 'Pune West',
  },
  {
    id: 'usr_003',
    name: 'Amit Singh',
    email: 'driver@sfo.com',
    passwords: ['Password@123', 'driver123'],
    role: 'DRIVER',
    status: 'ACTIVE',
    assignedHub: 'Pune West',
  },
  {
    id: 'usr_004',
    name: 'Priya Mehta',
    email: 'customer@sfo.com',
    passwords: ['Password@123', 'customer123'],
    role: 'CUSTOMER',
    status: 'ACTIVE',
    assignedHub: 'Mumbai Port',
  },
]

const demoRegisteredUsers = [...DEMO_USERS]

// ─── Role → Dashboard Path ────────────────────────────────────────────────────

export const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  SUPER_ADMIN: '/admin-dashboard',
  WAREHOUSE_MANAGER: '/manager-dashboard',
  DRIVER: '/driver-dashboard',
  CUSTOMER: '/customer-dashboard',
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const apiMode = useApiMode()

  // Probe backend health and rehydrate/verify JWT session on mount
  useEffect(() => {
    let mounted = true

    const init = async () => {
      try {
        const storedUserRaw = localStorage.getItem(AUTH_USER_KEY)
        const storedToken = getAccessToken()

        if (storedUserRaw) {
          const parsedUser = JSON.parse(storedUserRaw) as AuthUser
          if (mounted) setUser(parsedUser)
        }

        const mode = await checkBackendHealth()

        if (mode === 'LIVE' && storedToken && !isDemoToken(storedToken)) {
          try {
            const freshUser = await authApi.me()
            if (mounted) {
              setUser(freshUser)
              localStorage.setItem(AUTH_USER_KEY, JSON.stringify(freshUser))
            }
          } catch (err) {
            if (!isNetworkError(err) && mounted) {
              clearAuthSession()
              setUser(null)
            }
          }
        }
      } catch {
        clearAuthSession()
        if (mounted) setUser(null)
      } finally {
        if (mounted) setIsLoading(false)
      }
    }

    init()
    return () => {
      mounted = false
    }
  }, [])

  const getRoleDashboard = useCallback((role: UserRole) => {
    return ROLE_DASHBOARD_MAP[role]
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase()

    try {
      const auth = await authApi.login(cleanEmail, password)
      setAuthTokens(auth.accessToken, auth.refreshToken)
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(auth.user))
      setUser(auth.user)
      setApiMode('LIVE')
      return { success: true }
    } catch (err) {
      // Only fall back to Demo Auth when backend is unreachable
      if (!isNetworkError(err)) {
        return {
          success: false,
          error: extractApiErrorMessage(err, 'Invalid email or password.'),
        }
      }

      setApiMode('DEMO')
      const found = demoRegisteredUsers.find(
        u => u.email.toLowerCase() === cleanEmail && u.passwords.includes(password)
      )
      if (!found) {
        return {
          success: false,
          error: 'Backend offline (Demo Mode): use Password@123 with a demo account.',
        }
      }

      const { passwords: _pwds, ...authUser } = found
      void _pwds
      setAuthTokens(`demo-token-${authUser.id}`, `demo-refresh-${authUser.id}`)
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(authUser))
      setUser(authUser)
      return { success: true }
    }
  }, [])

  const register = useCallback(
    async (name: string, email: string, password: string, role: UserRole) => {
      const cleanEmail = email.trim().toLowerCase()

      try {
        const auth = await authApi.register(name.trim(), cleanEmail, password, role)
        setAuthTokens(auth.accessToken, auth.refreshToken)
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(auth.user))
        setUser(auth.user)
        setApiMode('LIVE')
        return { success: true }
      } catch (err) {
        if (!isNetworkError(err)) {
          return {
            success: false,
            error: extractApiErrorMessage(err, 'Registration failed.'),
          }
        }

        setApiMode('DEMO')
        const exists = demoRegisteredUsers.some(u => u.email.toLowerCase() === cleanEmail)
        if (exists) {
          return { success: false, error: 'An account with this email already exists.' }
        }

        const newUser = {
          id: `usr_${Date.now()}`,
          name: name.trim(),
          email: cleanEmail,
          passwords: [password],
          role,
          status: 'ACTIVE' as const,
          assignedHub: 'Mumbai Port',
        }
        demoRegisteredUsers.push(newUser)

        const { passwords: _pwds, ...authUser } = newUser
        void _pwds
        setAuthTokens(`demo-token-${authUser.id}`, `demo-refresh-${authUser.id}`)
        localStorage.setItem(AUTH_USER_KEY, JSON.stringify(authUser))
        setUser(authUser)
        return { success: true }
      }
    },
    []
  )

  const logout = useCallback(() => {
    setUser(null)
    clearAuthSession()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        apiMode,
        login,
        register,
        logout,
        getRoleDashboard,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

// ─── Redirect Hook (needs router context) ─────────────────────────────────────

export const useAuthRedirect = () => {
  const { user, isAuthenticated, getRoleDashboard } = useAuth()
  const navigate = useNavigate()

  const redirectToRoleDashboard = useCallback(() => {
    if (isAuthenticated && user) {
      navigate(getRoleDashboard(user.role), { replace: true })
    }
  }, [isAuthenticated, user, navigate, getRoleDashboard])

  return { redirectToRoleDashboard }
}
