export interface User {
  id: string
  email: string
  name: string
  organizationId: string
  role: "admin" | "manager" | "operator"
  createdAt: Date
  updatedAt: Date
}

export interface Organization {
  id: string
  name: string
  address: string
  contactEmail: string
  contactPhone: string
  createdAt: Date
  updatedAt: Date
}

export interface Vehicle {
  id: string
  organizationId: string
  name: string
  type: "van" | "truck" | "bike" | "car"
  maxWeight: number // in kg
  maxVolume: number // in cubic meters
  costPerKm: number
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Customer {
  id: string
  organizationId: string
  name: string
  email?: string
  phone?: string
  address: string
  latitude: number
  longitude: number
  createdAt: Date
  updatedAt: Date
}

export interface Order {
  id: string
  organizationId: string
  customerId: string
  orderNumber: string
  weight: number // in kg
  volume: number // in cubic meters
  value: number // monetary value
  priority: "low" | "medium" | "high" | "urgent"
  status: "pending" | "assigned" | "in_transit" | "delivered" | "cancelled"
  deliveryDate: Date
  timeWindow?: {
    start: string // HH:MM format
    end: string // HH:MM format
  }
  specialInstructions?: string
  createdAt: Date
  updatedAt: Date
  customer?: Customer
}

export interface DeliveryRun {
  id: string
  organizationId: string
  vehicleId: string
  driverId?: string
  name: string
  status: "planned" | "in_progress" | "completed" | "cancelled"
  plannedDate: Date
  actualStartTime?: Date
  actualEndTime?: Date
  totalDistance: number // in km
  totalDuration: number // in minutes
  totalCost: number
  createdAt: Date
  updatedAt: Date
  vehicle?: Vehicle
  orders?: Order[]
  route?: RouteStop[]
}

export interface RouteStop {
  id: string
  runId: string
  orderId: string
  sequence: number
  estimatedArrival: Date
  actualArrival?: Date
  status: "pending" | "arrived" | "completed" | "failed"
  notes?: string
  order?: Order
}

export interface OptimizationResult {
  selectedOrders: Order[]
  totalValue: number
  totalWeight: number
  totalVolume: number
  utilizationRate: number
  route: RouteStop[]
  totalDistance: number
  totalDuration: number
  estimatedCost: number
}

export interface KPIMetrics {
  totalOrders: number
  completedOrders: number
  completionRate: number
  averageDeliveryTime: number
  totalRevenue: number
  totalCost: number
  profitMargin: number
  vehicleUtilization: number
  customerSatisfaction: number
}

export interface OptimizationParams {
  vehicleId: string
  maxWeight: number
  maxVolume: number
  deliveryDate: Date
  timeWindowStart?: string
  timeWindowEnd?: string
  priorityWeights: {
    value: number
    priority: number
    timeWindow: number
  }
}
