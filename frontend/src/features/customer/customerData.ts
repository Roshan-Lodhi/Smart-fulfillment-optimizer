// ─── Types ────────────────────────────────────────────────────────────────────

export type OrderStatus = 'placed' | 'processing' | 'out_for_delivery' | 'delivered'
export type PastOrderStatus = 'Delivered' | 'Cancelled'

export interface TrackingStage {
  id: OrderStatus
  label: string
  description: string
  timestamp: string | null
}

export interface ActiveOrder {
  trackingId: string
  eta: string
  etaDate: string
  packageWeight: string
  packageVolume: string
  packageDescription: string
  currentStatus: OrderStatus
  stages: TrackingStage[]
  customerLat: number
  customerLng: number
  truckLat: number
  truckLng: number
}

export interface DriverInfo {
  name: string
  vehicleNumber: string
  vehicleType: string
  maskedPhone: string
  rating: number
  completedDeliveries: number
  avatar: string
}

export interface PastOrder {
  id: string
  orderId: string
  date: string
  description: string
  amount: string
  status: PastOrderStatus
  weight: string
}

// ─── Mock Active Order ────────────────────────────────────────────────────────

export const MOCK_ACTIVE_ORDER: ActiveOrder = {
  trackingId: 'SFO-2024-TRK-8842',
  eta: '3:45 PM',
  etaDate: 'Today, Jun 21',
  packageWeight: '4.2 kg',
  packageVolume: '0.3 m³',
  packageDescription: 'Electronics & Accessories (2 items)',
  currentStatus: 'out_for_delivery',
  customerLat: 18.5204,
  customerLng: 73.8567,
  truckLat: 18.5480,
  truckLng: 73.8350,
  stages: [
    {
      id: 'placed',
      label: 'Order Placed',
      description: 'Your order has been confirmed',
      timestamp: 'Jun 21, 9:00 AM',
    },
    {
      id: 'processing',
      label: 'Processing at Warehouse',
      description: 'Order packed and ready to ship',
      timestamp: 'Jun 21, 10:30 AM',
    },
    {
      id: 'out_for_delivery',
      label: 'Out for Delivery',
      description: 'Driver is on the way to you',
      timestamp: 'Jun 21, 12:15 PM',
    },
    {
      id: 'delivered',
      label: 'Delivered',
      description: 'Package delivered successfully',
      timestamp: null,
    },
  ],
}

// ─── Mock Driver Info ─────────────────────────────────────────────────────────

export const MOCK_DRIVER: DriverInfo = {
  name: 'Amit Singh',
  vehicleNumber: 'MH 12 AB 4567',
  vehicleType: 'Medium Delivery Van',
  maskedPhone: '+91 98765 *****',
  rating: 4.8,
  completedDeliveries: 1247,
  avatar: 'AS',
}

// ─── Mock Past Orders ─────────────────────────────────────────────────────────

export const MOCK_PAST_ORDERS: PastOrder[] = [
  {
    id: 'po-001',
    orderId: 'SFO-2024-TRK-7731',
    date: 'Jun 18, 2024',
    description: 'Home Appliances (1 item)',
    amount: '₹2,499',
    status: 'Delivered',
    weight: '8.5 kg',
  },
  {
    id: 'po-002',
    orderId: 'SFO-2024-TRK-7623',
    date: 'Jun 14, 2024',
    description: 'Books & Stationery (5 items)',
    amount: '₹899',
    status: 'Delivered',
    weight: '2.1 kg',
  },
  {
    id: 'po-003',
    orderId: 'SFO-2024-TRK-7501',
    date: 'Jun 10, 2024',
    description: 'Clothing & Apparel (3 items)',
    amount: '₹3,250',
    status: 'Delivered',
    weight: '1.8 kg',
  },
  {
    id: 'po-004',
    orderId: 'SFO-2024-TRK-7389',
    date: 'Jun 5, 2024',
    description: 'Grocery Bundle (10 items)',
    amount: '₹1,120',
    status: 'Cancelled',
    weight: '6.4 kg',
  },
  {
    id: 'po-005',
    orderId: 'SFO-2024-TRK-7201',
    date: 'May 28, 2024',
    description: 'Sports Equipment (2 items)',
    amount: '₹5,780',
    status: 'Delivered',
    weight: '12.3 kg',
  },
  {
    id: 'po-006',
    orderId: 'SFO-2024-TRK-7044',
    date: 'May 20, 2024',
    description: 'Kitchen Utensils (4 items)',
    amount: '₹1,890',
    status: 'Delivered',
    weight: '5.7 kg',
  },
]

// ─── Stage ordering ───────────────────────────────────────────────────────────

export const STAGE_ORDER: OrderStatus[] = ['placed', 'processing', 'out_for_delivery', 'delivered']

export function getStageIndex(status: OrderStatus): number {
  return STAGE_ORDER.indexOf(status)
}
