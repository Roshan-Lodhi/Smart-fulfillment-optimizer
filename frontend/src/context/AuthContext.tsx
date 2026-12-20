import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

// ─── Types ────────────────────────────────────────────────────────────────────

export type UserRole = 'SUPER_ADMIN' | 'WAREHOUSE_MANAGER' | 'DRIVER' | 'CUSTOMER'

export interface AuthUser {
  id: string
  name: string
  email: string
  role: UserRole
  avatar?: string
}

interface AuthContextValue {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (name: string, email: string, password: string, role: UserRole) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  getRoleDashboard: (role: UserRole) => string
}

// ─── Mock Users ───────────────────────────────────────────────────────────────

const MOCK_USERS: Array<AuthUser & { password: string }> = [
  {
    id: 'usr_001',
    name: 'Super Admin',
    email: 'admin@sfo.com',
    password: 'admin123',
    role: 'SUPER_ADMIN',
  },
  {
    id: 'usr_002',
    name: 'Rajesh Kumar',
    email: 'manager@sfo.com',
    password: 'manager123',
    role: 'WAREHOUSE_MANAGER',
  },
  {
    id: 'usr_003',
    name: 'Amit Singh',
    email: 'driver@sfo.com',
    password: 'driver123',
    role: 'DRIVER',
  },
  {
    id: 'usr_004',
    name: 'Priya Mehta',
    email: 'customer@sfo.com',
    password: 'customer123',
    role: 'CUSTOMER',
  },
]

// Mock registered users storage (persisted in memory for the session)
let registeredUsers = [...MOCK_USERS]

// ─── Role → Dashboard Path ────────────────────────────────────────────────────

export const ROLE_DASHBOARD_MAP: Record<UserRole, string> = {
  SUPER_ADMIN: '/admin-dashboard',
  WAREHOUSE_MANAGER: '/manager-dashboard',
  DRIVER: '/driver-dashboard',
  CUSTOMER: '/customer-dashboard',
}

// ─── Storage Key ──────────────────────────────────────────────────────────────

const STORAGE_KEY = 'sfo_auth_user'

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthContextValue | null>(null)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Rehydrate from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        setUser(JSON.parse(stored))
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    } finally {
      setIsLoading(false)
    }
  }, [])

  const getRoleDashboard = useCallback((role: UserRole) => {
    return ROLE_DASHBOARD_MAP[role]
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    // Simulate network delay
    await new Promise(res => setTimeout(res, 600))

    const found = registeredUsers.find(
      u => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    )

    if (!found) {
      return { success: false, error: 'Invalid email or password. Try admin@sfo.com / admin123.' }
    }

    // Strip password before storing
    const { password: _pwd, ...authUser } = found
    void _pwd

    setUser(authUser)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser))
    return { success: true }
  }, [])

  const register = useCallback(async (name: string, email: string, password: string, role: UserRole) => {
    await new Promise(res => setTimeout(res, 600))

    const exists = registeredUsers.find(u => u.email.toLowerCase() === email.toLowerCase())
    if (exists) {
      return { success: false, error: 'An account with this email already exists.' }
    }

    const newUser = {
      id: `usr_${Date.now()}`,
      name,
      email,
      password,
      role,
    }
    registeredUsers.push(newUser)

    const { password: _pwd, ...authUser } = newUser
    void _pwd

    setUser(authUser)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(authUser))
    return { success: true }
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem(STORAGE_KEY)
  }, [])

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, isLoading, login, register, logout, getRoleDashboard }}>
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
