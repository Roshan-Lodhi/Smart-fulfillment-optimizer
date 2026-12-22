import { useEffect, useState } from 'react'
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios'

// ─── Configuration & Storage Keys ─────────────────────────────────────────────

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api'

export const ACCESS_TOKEN_KEY = 'sfo_access_token'
export const REFRESH_TOKEN_KEY = 'sfo_refresh_token'
export const AUTH_USER_KEY = 'sfo_auth_user'
const DEMO_TOKEN_PREFIX = 'demo-token-'

export type ApiMode = 'LIVE' | 'DEMO'

// ─── Global API Mode Store (Observable) ───────────────────────────────────────

let currentApiMode: ApiMode = 'DEMO'
const modeListeners = new Set<(mode: ApiMode) => void>()

export function getApiMode(): ApiMode {
  return currentApiMode
}

export function setApiMode(mode: ApiMode): void {
  if (currentApiMode !== mode) {
    currentApiMode = mode
    modeListeners.forEach(listener => listener(mode))
  }
}

export function subscribeApiMode(listener: (mode: ApiMode) => void): () => void {
  modeListeners.add(listener)
  return () => {
    modeListeners.delete(listener)
  }
}

export function useApiMode(): ApiMode {
  const [mode, setMode] = useState<ApiMode>(currentApiMode)
  useEffect(() => {
    setMode(currentApiMode)
    return subscribeApiMode(setMode)
  }, [])
  return mode
}

// ─── Token Helpers ────────────────────────────────────────────────────────────

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function isDemoToken(token: string | null): boolean {
  return !token || token.startsWith(DEMO_TOKEN_PREFIX)
}

export function setAuthTokens(accessToken: string, refreshToken?: string | null): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  }
}

export function clearAuthSession(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
  localStorage.removeItem('sfo_token')
}

// ─── Error Helpers ────────────────────────────────────────────────────────────

export function isNetworkError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false
  return !error.response || error.code === 'ERR_NETWORK' || error.code === 'ECONNABORTED'
}

export function extractApiErrorMessage(error: unknown, fallback = 'Request failed'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; error?: string; fieldErrors?: Record<string, string> }
      | undefined
    if (data?.fieldErrors && Object.keys(data.fieldErrors).length > 0) {
      const firstFieldErr = Object.values(data.fieldErrors)[0]
      if (firstFieldErr) return firstFieldErr
    }
    if (data?.message) return data.message
    if (data?.error) return data.error
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}

// ─── Axios Instance with JWT Refresh & Mode Detection ─────────────────────────

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
})

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean
}

let refreshInFlight: Promise<string | null> | null = null

async function attemptTokenRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken()
  if (!refreshToken || isDemoToken(refreshToken)) {
    return null
  }

  try {
    const response = await axios.post<BackendAuthResponse>(
      `${API_BASE_URL}/auth/refresh`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' }, timeout: 8000 }
    )
    const { accessToken, refreshToken: nextRefresh, user } = response.data
    setAuthTokens(accessToken, nextRefresh)
    if (user) {
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    }
    setApiMode('LIVE')
    return accessToken
  } catch {
    return null
  }
}

apiClient.interceptors.request.use(
  config => {
    const token = getAccessToken()
    if (token && !isDemoToken(token)) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  error => Promise.reject(error)
)

apiClient.interceptors.response.use(
  response => {
    setApiMode('LIVE')
    return response
  },
  async (error: AxiosError) => {
    if (isNetworkError(error)) {
      setApiMode('DEMO')
      return Promise.reject(error)
    }

    setApiMode('LIVE')
    const originalRequest = error.config as RetryableRequestConfig | undefined
    const status = error.response?.status
    const url = originalRequest?.url ?? ''

    const isAuthEndpoint =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/refresh')

    if (
      status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !isAuthEndpoint &&
      !isDemoToken(getAccessToken())
    ) {
      originalRequest._retry = true

      if (!refreshInFlight) {
        refreshInFlight = attemptTokenRefresh().finally(() => {
          refreshInFlight = null
        })
      }

      const newAccessToken = await refreshInFlight
      if (newAccessToken) {
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
        return apiClient(originalRequest)
      }

      clearAuthSession()
      if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
        window.location.assign('/login')
      }
    }

    return Promise.reject(error)
  }
)

// ─── Health Probe ─────────────────────────────────────────────────────────────

export async function checkBackendHealth(): Promise<ApiMode> {
  try {
    await axios.get(`${API_BASE_URL}/health`, { timeout: 2500 })
    setApiMode('LIVE')
    return 'LIVE'
  } catch {
    setApiMode('DEMO')
    return 'DEMO'
  }
}

// ─── Backend DTO Types ────────────────────────────────────────────────────────

export type BackendRole = 'SUPER_ADMIN' | 'WAREHOUSE_MANAGER' | 'DRIVER' | 'CUSTOMER'
export type BackendUserStatus = 'ACTIVE' | 'SUSPENDED'
export type BackendOrderStatus =
  | 'PENDING'
  | 'PACKED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
export type BackendVehicleStatus = 'IDLE' | 'ON_ROUTE' | 'MAINTENANCE'
export type BackendWarehouseStatus = 'ACTIVE' | 'INACTIVE'

export interface BackendUser {
  id: string
  name: string
  email: string
  role: BackendRole
  status: BackendUserStatus
  assignedHub?: string
  createdAt?: string
}

export interface BackendAuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresInMs: number
  user: BackendUser
}

export interface BackendOrder {
  id: string
  trackingCode: string
  customerName: string
  customerEmail: string
  address: string
  latitude: number
  longitude: number
  weight: number
  volume: number
  value: number
  penalty: number
  dueBy: string
  status: BackendOrderStatus
  assignedVehicleId?: string
  assignedDriverId?: string
  otp?: string
  createdAt?: string
}

export interface BackendOrderPayload {
  trackingCode?: string
  customerName: string
  customerEmail: string
  address: string
  latitude: number
  longitude: number
  weight: number
  volume: number
  value: number
  penalty: number
  dueBy: string
  status?: BackendOrderStatus
  assignedVehicleId?: string
  assignedDriverId?: string
  otp?: string
}

export interface BackendVehicle {
  id: string
  vehicleNumber: string
  type: string
  maxWeightKg: number
  maxVolumeCbm: number
  driverId?: string
  warehouseId?: string
  status: BackendVehicleStatus
  createdAt?: string
}

export interface BackendVehiclePayload {
  vehicleNumber: string
  type: string
  maxWeightKg: number
  maxVolumeCbm: number
  driverId?: string
  warehouseId?: string
  status?: BackendVehicleStatus
}

export interface BackendWarehouse {
  id: string
  name: string
  city: string
  address: string
  latitude: number
  longitude: number
  managerId?: string
  capacity: number
  status: BackendWarehouseStatus
  createdAt?: string
}

export interface BackendWarehousePayload {
  name: string
  city: string
  address: string
  latitude: number
  longitude: number
  managerId?: string
  capacity: number
  status?: BackendWarehouseStatus
}

export interface BackendOptimizationKpis {
  profit: number
  totalValue: number
  penaltySaved: number
  distanceKm: number
  fuelCost: number
  weightUtilPct: number
  volumeUtilPct: number
  estimatedDurationMins: number
  packedCount: number
  rejectedCount: number
}

export interface BackendOrderedStop {
  orderId: string
  trackingCode: string
  customerName: string
  sequence: number
  address: string
  lat: number
  lng: number
  weight: number
  volume: number
  value: number
  penalty: number
  distanceFromPrevKm: number
  etaMinutes: number
}

export interface BackendRejectedOrder {
  orderId: string
  trackingCode: string
  customerName: string
  weight: number
  volume: number
  value: number
  penalty: number
  reason: string
}

export interface BackendOptimizationRun {
  id: string
  warehouseId: string
  vehicleId: string
  driverId?: string
  algorithmUsed: string
  executionTimeMs: number
  orderedStops: BackendOrderedStop[]
  rejectedOrders: BackendRejectedOrder[]
  rejectedOrderIds: string[]
  kpis: BackendOptimizationKpis
  status: 'PLANNED' | 'DISPATCHED' | 'COMPLETED'
  createdBy?: string
  createdAt?: string
}

export interface BackendSimulationComparison {
  warehouseId: string
  vehicleId: string
  baselineAlgorithm: string
  simulatedAlgorithm: string
  baselineMaxWeightKg: number
  baselineMaxVolumeCbm: number
  simulatedMaxWeightKg: number
  simulatedMaxVolumeCbm: number
  baselineKpis: BackendOptimizationKpis
  simulatedKpis: BackendOptimizationKpis
  deltas: {
    profitDelta: number
    penaltySavedDelta: number
    distanceKmDelta: number
    fuelCostDelta: number
    weightUtilPctDelta: number
    volumeUtilPctDelta: number
    packedCountDelta: number
  }
  baselineStops: BackendOrderedStop[]
  simulatedStops: BackendOrderedStop[]
}

export interface BackendSimulationSnapshot {
  id: string
  name: string
  warehouseId: string
  vehicleId: string
  weightDeltaPct: number
  volumeDeltaPct: number
  fuelPricePerLitre: number
  penaltyMultiplier: number
  baselineKpis: BackendOptimizationKpis
  simulatedKpis: BackendOptimizationKpis
  createdBy?: string
  createdAt?: string
}

export interface BackendAnalyticsSummary {
  totalOrders: number
  ordersByStatus: Record<BackendOrderStatus, number>
  totalVehicles: number
  vehiclesOnRoute: number
  vehiclesIdle: number
  vehiclesMaintenance: number
  fleetUtilizationPct: number
  totalOptimizationRuns: number
  totalProfit: number
  totalPenaltySaved: number
  averageDistanceKm: number
  averageFuelCost: number
  averageWeightUtilPct: number
  averageVolumeUtilPct: number
}

// ─── Domain API Modules ───────────────────────────────────────────────────────

export const authApi = {
  login: (email: string, password: string) =>
    apiClient.post<BackendAuthResponse>('/auth/login', { email, password }).then(r => r.data),

  register: (name: string, email: string, password: string, role: BackendRole) =>
    apiClient
      .post<BackendAuthResponse>('/auth/register', { name, email, password, role })
      .then(r => r.data),

  refresh: (refreshToken: string) =>
    apiClient.post<BackendAuthResponse>('/auth/refresh', { refreshToken }).then(r => r.data),

  me: () => apiClient.get<BackendUser>('/auth/me').then(r => r.data),
}

export const ordersApi = {
  list: (params?: { status?: BackendOrderStatus; search?: string }) =>
    apiClient.get<BackendOrder[]>('/orders', { params }).then(r => r.data),

  getById: (id: string) => apiClient.get<BackendOrder>(`/orders/${id}`).then(r => r.data),

  track: (trackingCode: string) =>
    apiClient.get<BackendOrder>(`/orders/track/${encodeURIComponent(trackingCode)}`).then(r => r.data),

  create: (payload: BackendOrderPayload) =>
    apiClient.post<BackendOrder>('/orders', payload).then(r => r.data),

  bulkImport: (payload: BackendOrderPayload[]) =>
    apiClient.post<BackendOrder[]>('/orders/bulk', payload).then(r => r.data),

  update: (id: string, payload: BackendOrderPayload) =>
    apiClient.put<BackendOrder>(`/orders/${id}`, payload).then(r => r.data),

  updateStatus: (id: string, status: BackendOrderStatus, otp?: string) =>
    apiClient
      .patch<BackendOrder>(`/orders/${id}/status`, { status, otp })
      .then(r => r.data),

  remove: (id: string) => apiClient.delete(`/orders/${id}`),
}

export const vehiclesApi = {
  list: (params?: { status?: BackendVehicleStatus; warehouseId?: string }) =>
    apiClient.get<BackendVehicle[]>('/vehicles', { params }).then(r => r.data),

  create: (payload: BackendVehiclePayload) =>
    apiClient.post<BackendVehicle>('/vehicles', payload).then(r => r.data),

  update: (id: string, payload: BackendVehiclePayload) =>
    apiClient.put<BackendVehicle>(`/vehicles/${id}`, payload).then(r => r.data),

  remove: (id: string) => apiClient.delete(`/vehicles/${id}`),
}

export const warehousesApi = {
  list: (params?: { status?: BackendWarehouseStatus }) =>
    apiClient.get<BackendWarehouse[]>('/warehouses', { params }).then(r => r.data),

  create: (payload: BackendWarehousePayload) =>
    apiClient.post<BackendWarehouse>('/warehouses', payload).then(r => r.data),

  update: (id: string, payload: BackendWarehousePayload) =>
    apiClient.put<BackendWarehouse>(`/warehouses/${id}`, payload).then(r => r.data),
}

export const runsApi = {
  optimize: (payload: {
    warehouseId: string
    vehicleId: string
    orderIds?: string[]
    fuelPricePerLitre?: number
    penaltyMultiplier?: number
    commitDispatch: boolean
  }) => apiClient.post<BackendOptimizationRun>('/runs/optimize', payload).then(r => r.data),

  list: () => apiClient.get<BackendOptimizationRun[]>('/runs').then(r => r.data),

  getById: (id: string) =>
    apiClient.get<BackendOptimizationRun>(`/runs/${id}`).then(r => r.data),
}

export const simulationsApi = {
  run: (payload: {
    warehouseId: string
    vehicleId: string
    orderIds?: string[]
    weightDeltaPct: number
    volumeDeltaPct: number
    fuelPricePerLitre: number
    penaltyMultiplier: number
  }) =>
    apiClient
      .post<BackendSimulationComparison>('/simulations/run', payload)
      .then(r => r.data),

  saveSnapshot: (payload: {
    name: string
    warehouseId: string
    vehicleId: string
    weightDeltaPct: number
    volumeDeltaPct: number
    fuelPricePerLitre: number
    penaltyMultiplier: number
    baselineKpis?: BackendOptimizationKpis
    simulatedKpis?: BackendOptimizationKpis
  }) =>
    apiClient
      .post<BackendSimulationSnapshot>('/simulations/snapshots', payload)
      .then(r => r.data),

  listSnapshots: () =>
    apiClient.get<BackendSimulationSnapshot[]>('/simulations/snapshots').then(r => r.data),

  deleteSnapshot: (id: string) => apiClient.delete(`/simulations/snapshots/${id}`),
}

export const analyticsApi = {
  summary: () => apiClient.get<BackendAnalyticsSummary>('/analytics/summary').then(r => r.data),
}

export const adminUsersApi = {
  list: (params?: { role?: BackendRole; search?: string }) =>
    apiClient.get<BackendUser[]>('/admin/users', { params }).then(r => r.data),

  create: (payload: {
    name: string
    email: string
    password: string
    role: BackendRole
    status?: BackendUserStatus
    assignedHub?: string
  }) => apiClient.post<BackendUser>('/admin/users', payload).then(r => r.data),

  updateStatus: (id: string, status: BackendUserStatus) =>
    apiClient.patch<BackendUser>(`/admin/users/${id}/status`, { status }).then(r => r.data),
}
