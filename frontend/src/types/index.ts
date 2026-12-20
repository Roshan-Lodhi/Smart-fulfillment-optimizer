// Core domain types for Smart Fulfillment Optimizer

export interface Order {
  id: string
  orderNumber: string
  customerId?: string
  customerName: string
  customerPhone?: string
  customerEmail?: string
  deliveryAddress: string
  city?: string
  state?: string
  pincode?: string
  country?: string
  latitude?: number
  longitude?: number
  geocoded?: boolean
  geocodingStatus?: 'PENDING' | 'SUCCESS' | 'FAILED' | 'MANUAL'
  weightKg: number
  volumeCbm: number
  valueCurrency: number
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'
  isCod?: boolean
  codAmount?: number
  expectedDelivery?: string
  deliveryTimeWindowStart?: string
  deliveryTimeWindowEnd?: string
  penaltyPerHour?: number
  maxPenalty?: number
  status: 'PENDING' | 'ASSIGNED' | 'IN_TRANSIT' | 'DELIVERED' | 'REJECTED' | 'CANCELLED'
  warehouseId?: string
  assignedRouteId?: string
  routeSequence?: number
  distanceKm?: number
  etaMinutes?: number
  specialInstructions?: string
  createdAt?: string
  updatedAt?: string
}

export interface Warehouse {
  id: string
  name: string
  code: string
  address: string
  city?: string
  state?: string
  pincode?: string
  country?: string
  latitude: number
  longitude: number
  totalCapacityKg?: number
  totalCapacityCbm?: number
  usedCapacityKg?: number
  usedCapacityCbm?: number
  managerId?: string
  managerName?: string
  managerPhone?: string
  managerEmail?: string
  operatingHoursStart?: string
  operatingHoursEnd?: string
  status: 'ACTIVE' | 'INACTIVE' | 'UNDER_MAINTENANCE'
  imageUrl?: string
  fuelPricePerLiter?: number
  fuelEfficiencyKmPerLiter?: number
  createdAt?: string
}

export interface Vehicle {
  id: string
  registrationNumber: string
  make: string
  model: string
  year?: number
  type: 'TRUCK' | 'VAN' | 'MINI_TRUCK' | 'BIKE'
  maxWeightKg: number
  maxVolumeCbm: number
  fuelType: 'DIESEL' | 'PETROL' | 'CNG' | 'ELECTRIC'
  fuelEfficiencyKmPerLiter?: number
  assignedDriverId?: string
  assignedWarehouseId?: string
  status: 'AVAILABLE' | 'ON_TRIP' | 'MAINTENANCE' | 'INACTIVE'
  currentLatitude?: number
  currentLongitude?: number
}

export interface Driver {
  id: string
  employeeId?: string
  firstName: string
  lastName: string
  phone: string
  email?: string
  profileImageUrl?: string
  licenseNumber?: string
  licenseType?: string
  assignedVehicleId?: string
  assignedWarehouseId?: string
  status: 'AVAILABLE' | 'ON_TRIP' | 'OFF_DUTY' | 'LEAVE'
  currentLatitude?: number
  currentLongitude?: number
  lastLocationUpdate?: string
  totalTrips?: number
  successfulDeliveries?: number
  averageRating?: number
  totalDistanceKm?: number
  presentToday?: boolean
}

export interface RouteStop {
  sequence: number
  orderId: string
  orderNumber?: string
  customerName: string
  customerPhone?: string
  address: string
  latitude: number
  longitude: number
  distanceFromPreviousKm?: number
  etaMinutes?: number
  estimatedArrival?: string
  weightKg?: number
  volumeCbm?: number
  orderValue?: number
  penalty?: number
  status: 'PENDING' | 'ARRIVED' | 'DELIVERED' | 'FAILED'
  isCod?: boolean
  codAmount?: number
}

export interface OptimizationResult {
  id?: string
  warehouseId: string
  vehicleId: string
  driverId?: string
  algorithmUsed: string
  selectionAlgorithm: string
  status: string
  totalOrders: number
  selectedOrders: number
  rejectedOrders: number
  selectedOrderIds: string[]
  rejectedOrderIds: string[]
  routeStops: RouteStop[]
  routeCoordinates: [number, number][] // [lat, lng]
  totalDistanceKm: number
  totalDurationMinutes: number
  totalWeightKg: number
  totalVolumeCbm: number
  weightUtilizationPercent: number
  volumeUtilizationPercent: number
  estimatedFuelLiters: number
  estimatedFuelCost: number
  totalOrderValue: number
  penaltySaved: number
  estimatedProfit: number
  warehouseLatitude: number
  warehouseLongitude: number
  warehouseName: string
  warehouseAddress: string
  createdAt?: string
}

export interface DashboardData {
  totalOrders: number
  pendingOrders: number
  inTransitOrders: number
  deliveredOrders: number
  rejectedOrders: number
  totalRevenue: number
  totalFuelCost: number
  totalPenaltySaved: number
  estimatedProfit: number
  profitMargin: number
  totalVehicles: number
  activeVehicles: number
  totalDrivers: number
  activeDrivers: number
  totalWarehouses: number
  totalDistanceKm: number
  averageWeightUtilization: number
  averageVolumeUtilization: number
  totalOptimizationRuns: number
  todayOrders: number
  todayDeliveries: number
  todayRevenue: number
  todayDistance: number
}

export interface OptimizeRequest {
  warehouseId: string
  vehicleId: string
  driverId?: string
  vehicleMaxWeightKg: number
  vehicleMaxVolumeCbm: number
  fuelPricePerLiter: number
  fuelEfficiencyKmPerLiter: number
  shiftDurationMinutes?: number
  deliveryDate?: string
}

export interface SimulateRequest {
  warehouseId: string
  vehicleId: string
  vehicleMaxWeightKg: number
  vehicleMaxVolumeCbm: number
  fuelPricePerLiter: number
  fuelEfficiencyKmPerLiter: number
  shiftDurationMinutes?: number
  penaltyMultiplier?: number
  deliveryDate?: string
}

export interface DriverLocation {
  id?: string
  driverId: string
  optimizationResultId?: string
  latitude: number
  longitude: number
  speedKmh?: number
  heading?: number
  recordedAt?: string
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  errorCode?: string
  timestamp?: string
}

export type MarkerType = 'warehouse' | 'selected' | 'rejected' | 'delivered' | 'driver' | 'failed'

export type Theme = 'dark' | 'light'
