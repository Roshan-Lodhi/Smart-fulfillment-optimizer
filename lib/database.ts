import type { Order, Vehicle, Customer, Organization } from "./types"

// Mock data for development - in production this would connect to a real database
export const mockOrganization: Organization = {
  id: "org-1",
  name: "QuickDelivery Co.",
  address: "123 Warehouse St, Business District",
  contactEmail: "admin@quickdelivery.com",
  contactPhone: "+1-555-0123",
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
}

export const mockVehicles: Vehicle[] = [
  {
    id: "vehicle-1",
    organizationId: "org-1",
    name: "Van Alpha",
    type: "van",
    maxWeight: 1000,
    maxVolume: 10,
    costPerKm: 0.5,
    isActive: true,
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
  },
  {
    id: "vehicle-2",
    organizationId: "org-1",
    name: "Truck Beta",
    type: "truck",
    maxWeight: 3000,
    maxVolume: 25,
    costPerKm: 0.8,
    isActive: true,
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
  },
]

export const mockCustomers: Customer[] = [
  {
    id: "customer-1",
    organizationId: "org-1",
    name: "Tech Solutions Inc.",
    email: "orders@techsolutions.com",
    phone: "+1-555-0201",
    address: "456 Business Ave, Downtown",
    latitude: 40.7128,
    longitude: -74.006,
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
  },
  {
    id: "customer-2",
    organizationId: "org-1",
    name: "Retail Plus",
    email: "logistics@retailplus.com",
    phone: "+1-555-0202",
    address: "789 Commerce St, Midtown",
    latitude: 40.7589,
    longitude: -73.9851,
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
  },
  {
    id: "customer-3",
    organizationId: "org-1",
    name: "Global Imports",
    address: "321 Trade Blvd, Industrial Zone",
    latitude: 40.6892,
    longitude: -74.0445,
    createdAt: new Date("2024-01-01"),
    updatedAt: new Date("2024-01-01"),
  },
]

export const mockOrders: Order[] = [
  {
    id: "order-1",
    organizationId: "org-1",
    customerId: "customer-1",
    orderNumber: "ORD-2024-001",
    weight: 25,
    volume: 0.5,
    value: 500,
    priority: "high",
    status: "pending",
    deliveryDate: new Date("2024-12-28"),
    timeWindow: { start: "09:00", end: "12:00" },
    specialInstructions: "Fragile items - handle with care",
    createdAt: new Date("2024-12-27"),
    updatedAt: new Date("2024-12-27"),
    customer: mockCustomers[0],
  },
  {
    id: "order-2",
    organizationId: "org-1",
    customerId: "customer-2",
    orderNumber: "ORD-2024-002",
    weight: 15,
    volume: 0.3,
    value: 300,
    priority: "medium",
    status: "pending",
    deliveryDate: new Date("2024-12-28"),
    timeWindow: { start: "13:00", end: "17:00" },
    createdAt: new Date("2024-12-27"),
    updatedAt: new Date("2024-12-27"),
    customer: mockCustomers[1],
  },
  {
    id: "order-3",
    organizationId: "org-1",
    customerId: "customer-3",
    orderNumber: "ORD-2024-003",
    weight: 40,
    volume: 1.2,
    value: 800,
    priority: "urgent",
    status: "pending",
    deliveryDate: new Date("2024-12-28"),
    specialInstructions: "Requires signature on delivery",
    createdAt: new Date("2024-12-27"),
    updatedAt: new Date("2024-12-27"),
    customer: mockCustomers[2],
  },
  {
    id: "order-4",
    organizationId: "org-1",
    customerId: "customer-1",
    orderNumber: "ORD-2024-004",
    weight: 8,
    volume: 0.2,
    value: 150,
    priority: "low",
    status: "pending",
    deliveryDate: new Date("2024-12-29"),
    timeWindow: { start: "10:00", end: "16:00" },
    createdAt: new Date("2024-12-27"),
    updatedAt: new Date("2024-12-27"),
    customer: mockCustomers[0],
  },
  {
    id: "order-5",
    organizationId: "org-1",
    customerId: "customer-2",
    orderNumber: "ORD-2024-005",
    weight: 30,
    volume: 0.8,
    value: 600,
    priority: "high",
    status: "pending",
    deliveryDate: new Date("2024-12-28"),
    timeWindow: { start: "08:00", end: "11:00" },
    specialInstructions: "Loading dock access required",
    createdAt: new Date("2024-12-27"),
    updatedAt: new Date("2024-12-27"),
    customer: mockCustomers[1],
  },
]

// Database utility functions
export async function getOrders(): Promise<Order[]> {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 100))
  return mockOrders
}

export async function getVehicles(): Promise<Vehicle[]> {
  await new Promise((resolve) => setTimeout(resolve, 100))
  return mockVehicles
}

export async function getCustomers(): Promise<Customer[]> {
  await new Promise((resolve) => setTimeout(resolve, 100))
  return mockCustomers
}

export async function getOrderById(id: string): Promise<Order | null> {
  await new Promise((resolve) => setTimeout(resolve, 100))
  return mockOrders.find((order) => order.id === id) || null
}

export async function updateOrderStatus(id: string, status: Order["status"]): Promise<Order | null> {
  await new Promise((resolve) => setTimeout(resolve, 100))
  const order = mockOrders.find((order) => order.id === id)
  if (order) {
    order.status = status
    order.updatedAt = new Date()
    return order
  }
  return null
}
