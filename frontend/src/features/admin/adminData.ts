export type AdminTabId =
  | 'overview'
  | 'users'
  | 'warehouses'
  | 'analytics'
  | 'settings'

export type ManagedUserRole =
  | 'SUPER_ADMIN'
  | 'WAREHOUSE_MANAGER'
  | 'DRIVER'
  | 'CUSTOMER'

export type ManagedUserStatus = 'Active' | 'Suspended'

export interface ManagedUser {
  id: string
  name: string
  email: string
  role: ManagedUserRole
  assignedHub: string
  status: ManagedUserStatus
  joinedAt: string
}

export type WarehouseStatus = 'Operational' | 'High Load' | 'Maintenance'

export interface WarehouseHub {
  id: string
  code: string
  name: string
  city: string
  managerName: string
  activeFleet: number
  totalFleetCapacity: number
  storageUsedPct: number
  status: WarehouseStatus
  dailyOrders: number
}

export interface MonthlyFinancePoint {
  month: string
  revenue: number // in INR Lakhs
  fuelCost: number // in INR Lakhs
}

export interface AuditLogItem {
  id: string
  message: string
  actor: string
  hub: string
  timestamp: string
  category: 'optimization' | 'delivery' | 'security' | 'system'
}

export interface AdminNotification {
  id: string
  title: string
  description: string
  time: string
  unread: boolean
  type: 'alert' | 'success' | 'info'
}

export interface SystemSettingsState {
  heldKarpTspEnabled: boolean
  nearestNeighborFallback: boolean
  realTimeGeocoding: boolean
  maintenanceMode: boolean
}

export const HUB_OPTIONS: string[] = [
  'Bangalore Central',
  'Pune West',
  'Mumbai Port',
  'Delhi NCR',
  'Hyderabad South',
  'Global / All Hubs',
]

export const MONTHLY_REVENUE_VS_FUEL: MonthlyFinancePoint[] = [
  { month: 'Jan', revenue: 32.4, fuelCost: 11.2 },
  { month: 'Feb', revenue: 35.8, fuelCost: 11.9 },
  { month: 'Mar', revenue: 38.1, fuelCost: 12.1 },
  { month: 'Apr', revenue: 41.5, fuelCost: 11.4 },
  { month: 'May', revenue: 44.9, fuelCost: 10.8 },
  { month: 'Jun', revenue: 48.6, fuelCost: 10.2 },
]

export const INITIAL_WAREHOUSES: WarehouseHub[] = [
  {
    id: 'wh-1',
    code: 'BLR-01',
    name: 'Bangalore Central',
    city: 'Bengaluru, KA',
    managerName: 'Vikramaditya Rao',
    activeFleet: 24,
    totalFleetCapacity: 28,
    storageUsedPct: 84,
    status: 'Operational',
    dailyOrders: 412,
  },
  {
    id: 'wh-2',
    code: 'PUN-02',
    name: 'Pune West',
    city: 'Pune, MH',
    managerName: 'Rajesh Kumar',
    activeFleet: 18,
    totalFleetCapacity: 20,
    storageUsedPct: 91,
    status: 'High Load',
    dailyOrders: 328,
  },
  {
    id: 'wh-3',
    code: 'MUM-03',
    name: 'Mumbai Port',
    city: 'Mumbai, MH',
    managerName: 'Sneha Deshmukh',
    activeFleet: 30,
    totalFleetCapacity: 35,
    storageUsedPct: 76,
    status: 'Operational',
    dailyOrders: 506,
  },
  {
    id: 'wh-4',
    code: 'DEL-04',
    name: 'Delhi NCR',
    city: 'Gurugram, HR',
    managerName: 'Arjun Malhotra',
    activeFleet: 22,
    totalFleetCapacity: 26,
    storageUsedPct: 68,
    status: 'Operational',
    dailyOrders: 365,
  },
  {
    id: 'wh-5',
    code: 'HYD-05',
    name: 'Hyderabad South',
    city: 'Hyderabad, TS',
    managerName: 'Kavitha Reddy',
    activeFleet: 9,
    totalFleetCapacity: 16,
    storageUsedPct: 45,
    status: 'Maintenance',
    dailyOrders: 148,
  },
]

export const INITIAL_USERS: ManagedUser[] = [
  {
    id: 'usr_001',
    name: 'Super Admin',
    email: 'admin@sfo.com',
    role: 'SUPER_ADMIN',
    assignedHub: 'Global / All Hubs',
    status: 'Active',
    joinedAt: '2024-01-05',
  },
  {
    id: 'usr_002',
    name: 'Rajesh Kumar',
    email: 'manager@sfo.com',
    role: 'WAREHOUSE_MANAGER',
    assignedHub: 'Pune West',
    status: 'Active',
    joinedAt: '2024-02-14',
  },
  {
    id: 'usr_003',
    name: 'Amit Singh',
    email: 'driver@sfo.com',
    role: 'DRIVER',
    assignedHub: 'Pune West',
    status: 'Active',
    joinedAt: '2024-03-02',
  },
  {
    id: 'usr_004',
    name: 'Priya Mehta',
    email: 'customer@sfo.com',
    role: 'CUSTOMER',
    assignedHub: 'Mumbai Port',
    status: 'Active',
    joinedAt: '2024-03-19',
  },
  {
    id: 'usr_005',
    name: 'Vikramaditya Rao',
    email: 'vikram.rao@sfo.com',
    role: 'WAREHOUSE_MANAGER',
    assignedHub: 'Bangalore Central',
    status: 'Active',
    joinedAt: '2024-01-22',
  },
  {
    id: 'usr_006',
    name: 'Sneha Deshmukh',
    email: 'sneha.d@sfo.com',
    role: 'WAREHOUSE_MANAGER',
    assignedHub: 'Mumbai Port',
    status: 'Active',
    joinedAt: '2024-02-08',
  },
  {
    id: 'usr_007',
    name: 'Rohan Verma',
    email: 'rohan.verma@sfo.com',
    role: 'DRIVER',
    assignedHub: 'Bangalore Central',
    status: 'Active',
    joinedAt: '2024-04-11',
  },
  {
    id: 'usr_008',
    name: 'Manish Tiwari',
    email: 'manish.t@sfo.com',
    role: 'DRIVER',
    assignedHub: 'Delhi NCR',
    status: 'Suspended',
    joinedAt: '2024-04-28',
  },
  {
    id: 'usr_009',
    name: 'Ananya Iyer',
    email: 'ananya.iyer@enterprise.in',
    role: 'CUSTOMER',
    assignedHub: 'Bangalore Central',
    status: 'Active',
    joinedAt: '2024-05-03',
  },
  {
    id: 'usr_010',
    name: 'Karan Johar',
    email: 'karan.j@retailco.in',
    role: 'CUSTOMER',
    assignedHub: 'Delhi NCR',
    status: 'Suspended',
    joinedAt: '2024-05-15',
  },
]

export const RECENT_AUDIT_LOGS: AuditLogItem[] = [
  {
    id: 'log-1',
    message: 'New route optimized by Pune Hub (14 stops, Held-Karp DP in 42ms)',
    actor: 'Rajesh Kumar',
    hub: 'Pune West',
    timestamp: '2 mins ago',
    category: 'optimization',
  },
  {
    id: 'log-2',
    message: 'Driver Amit Singh completed 12/12 drops on Route #RT-409',
    actor: 'Amit Singh',
    hub: 'Pune West',
    timestamp: '14 mins ago',
    category: 'delivery',
  },
  {
    id: 'log-3',
    message: 'Mumbai Port exceeded 75% fleet deployment threshold',
    actor: 'System Monitor',
    hub: 'Mumbai Port',
    timestamp: '38 mins ago',
    category: 'system',
  },
  {
    id: 'log-4',
    message: 'Nearest Neighbor fallback triggered for 22-drop Delhi NCR batch',
    actor: 'Optimization Engine',
    hub: 'Delhi NCR',
    timestamp: '1 hr ago',
    category: 'optimization',
  },
  {
    id: 'log-5',
    message: 'Account Manish Tiwari flagged & suspended after SLA breach',
    actor: 'Super Admin',
    hub: 'Delhi NCR',
    timestamp: '3 hrs ago',
    category: 'security',
  },
]

export const INITIAL_NOTIFICATIONS: AdminNotification[] = [
  {
    id: 'notif-1',
    title: 'Pune West Approaching Storage Cap',
    description: 'Hub utilization reached 91%. Consider redistributing overflow to Mumbai Port.',
    time: '5m ago',
    unread: true,
    type: 'alert',
  },
  {
    id: 'notif-2',
    title: 'Weekly Optimization Report Ready',
    description: 'Avg. fuel savings improved by +4.2% across 5 active regional hubs.',
    time: '1h ago',
    unread: true,
    type: 'success',
  },
  {
    id: 'notif-3',
    title: 'Hyderabad South Scheduled Maintenance',
    description: 'Dock bay #3 undergoing automated sorter calibration.',
    time: '4h ago',
    unread: false,
    type: 'info',
  },
]

export const SOLVER_PERFORMANCE_BREAKDOWN = [
  { hub: 'Bangalore', heldKarpRuns: 142, heuristicRuns: 38, avgSavingsPct: 24.8, onTimePct: 97.4 },
  { hub: 'Pune West', heldKarpRuns: 118, heuristicRuns: 29, avgSavingsPct: 22.9, onTimePct: 96.8 },
  { hub: 'Mumbai Port', heldKarpRuns: 164, heuristicRuns: 54, avgSavingsPct: 21.6, onTimePct: 95.9 },
  { hub: 'Delhi NCR', heldKarpRuns: 126, heuristicRuns: 45, avgSavingsPct: 23.1, onTimePct: 96.2 },
  { hub: 'Hyderabad', heldKarpRuns: 64, heuristicRuns: 12, avgSavingsPct: 19.8, onTimePct: 94.7 },
]

export const INITIAL_SYSTEM_SETTINGS: SystemSettingsState = {
  heldKarpTspEnabled: true,
  nearestNeighborFallback: true,
  realTimeGeocoding: true,
  maintenanceMode: false,
}
