import api from './axios'
import { ApiResponse, OptimizationResult, OptimizeRequest, SimulateRequest, DashboardData } from '../types'

// ─── Optimization APIs ────────────────────────────────────────────────────────

export const optimizationApi = {
  /**
   * Run full optimization (Knapsack + TSP + OSRM)
   */
  optimize: async (request: OptimizeRequest): Promise<OptimizationResult> => {
    const res = await api.post<ApiResponse<OptimizationResult>>('/optimize', request)
    return res.data.data
  },

  /**
   * Run simulation with custom parameters
   */
  simulate: async (request: SimulateRequest): Promise<OptimizationResult> => {
    const res = await api.post<ApiResponse<OptimizationResult>>('/simulate', request)
    return res.data.data
  },

  /**
   * Get optimization result by ID
   */
  getRoute: async (id: string): Promise<OptimizationResult> => {
    const res = await api.get<ApiResponse<OptimizationResult>>(`/routes/${id}`)
    return res.data.data
  },

  /**
   * Get recent optimization results
   */
  getRecentRoutes: async (): Promise<OptimizationResult[]> => {
    const res = await api.get<ApiResponse<OptimizationResult[]>>('/routes')
    return res.data.data
  },
}

// ─── Order APIs ───────────────────────────────────────────────────────────────

export const orderApi = {
  getAll: async () => {
    const res = await api.get<ApiResponse<any[]>>('/orders')
    return res.data.data
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<any>>(`/orders/${id}`)
    return res.data.data
  },

  uploadCsv: async (file: File, warehouseId: string) => {
    const form = new FormData()
    form.append('file', file)
    form.append('warehouseId', warehouseId)
    const res = await api.post<ApiResponse<any[]>>('/orders/upload/csv', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    })
    return res.data
  },

  uploadExcel: async (file: File, warehouseId: string) => {
    const form = new FormData()
    form.append('file', file)
    form.append('warehouseId', warehouseId)
    const res = await api.post<ApiResponse<any[]>>('/orders/upload/excel', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    })
    return res.data
  },

  updateStatus: async (id: string, status: string) => {
    const res = await api.put<ApiResponse<any>>(`/orders/${id}/status`, { status })
    return res.data.data
  },

  setCoordinates: async (id: string, lat: number, lon: number) => {
    const res = await api.put<ApiResponse<any>>(`/orders/${id}/coordinates`, { lat, lon })
    return res.data.data
  },

  retryGeocode: async () => {
    const res = await api.post<ApiResponse<string>>('/orders/geocode/retry')
    return res.data
  },

  delete: async (id: string) => {
    await api.delete(`/orders/${id}`)
  },
}

// ─── Dashboard APIs ───────────────────────────────────────────────────────────

export const dashboardApi = {
  getDashboard: async (): Promise<DashboardData> => {
    const res = await api.get<ApiResponse<DashboardData>>('/dashboard')
    return res.data.data
  },
}

// ─── Warehouse APIs ───────────────────────────────────────────────────────────

export const warehouseApi = {
  getAll: async () => {
    const res = await api.get<ApiResponse<any[]>>('/warehouses')
    return res.data.data
  },

  getActive: async () => {
    const res = await api.get<ApiResponse<any[]>>('/warehouses/active')
    return res.data.data
  },

  getById: async (id: string) => {
    const res = await api.get<ApiResponse<any>>(`/warehouses/${id}`)
    return res.data.data
  },

  create: async (data: any) => {
    const res = await api.post<ApiResponse<any>>('/warehouses', data)
    return res.data.data
  },

  update: async (id: string, data: any) => {
    const res = await api.put<ApiResponse<any>>(`/warehouses/${id}`, data)
    return res.data.data
  },

  delete: async (id: string) => {
    await api.delete(`/warehouses/${id}`)
  },
}

// ─── Tracking APIs ────────────────────────────────────────────────────────────

export const trackingApi = {
  updateLocation: async (driverId: string, lat: number, lon: number,
                         speed = 0, optimizationId = '') => {
    const res = await api.post<ApiResponse<any>>('/tracking/location', {
      driverId, latitude: lat, longitude: lon, speed, optimizationId,
    })
    return res.data.data
  },

  getDriverTrail: async (driverId: string) => {
    const res = await api.get<ApiResponse<any[]>>(`/tracking/driver/${driverId}/trail`)
    return res.data.data
  },

  getLatestLocation: async (driverId: string) => {
    const res = await api.get<ApiResponse<any>>(`/tracking/driver/${driverId}/location`)
    return res.data.data
  },
}
