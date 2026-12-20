// ─── Types ────────────────────────────────────────────────────────────────────

export type StopStatus = 'completed' | 'next' | 'pending'

export interface DeliveryStop {
  id: string
  stopNumber: number
  customerName: string
  address: string
  city: string
  weight: string   // e.g. "12.5 kg"
  volume: string   // e.g. "0.8 m³"
  status: StopStatus
  eta: string      // e.g. "10:45 AM"
  lat: number
  lng: number
  notes?: string
}

export interface CurrentRun {
  vehicleId: string
  vehiclePlate: string
  vehicleType: string
  totalStops: number
  completedStops: number
  shiftStart: string
  shiftEnd: string
  driverName: string
}

// ─── Mock Data ────────────────────────────────────────────────────────────────

export const MOCK_RUN: CurrentRun = {
  vehicleId: 'VH-042',
  vehiclePlate: 'MH 12 AB 4567',
  vehicleType: 'Medium Truck (3.5T)',
  totalStops: 10,
  completedStops: 4,
  shiftStart: '08:00 AM',
  shiftEnd: '06:00 PM',
  driverName: 'Amit Singh',
}

export const MOCK_STOPS: DeliveryStop[] = [
  {
    id: 'stop-001',
    stopNumber: 1,
    customerName: 'Ravi Electronics',
    address: '14, MG Road',
    city: 'Pune, MH 411001',
    weight: '8.2 kg',
    volume: '0.4 m³',
    status: 'completed',
    eta: '08:45 AM',
    lat: 18.5204,
    lng: 73.8567,
  },
  {
    id: 'stop-002',
    stopNumber: 2,
    customerName: 'BlueStar Traders',
    address: '27, Shivaji Nagar',
    city: 'Pune, MH 411005',
    weight: '15.0 kg',
    volume: '0.9 m³',
    status: 'completed',
    eta: '09:15 AM',
    lat: 18.5308,
    lng: 73.8474,
  },
  {
    id: 'stop-003',
    stopNumber: 3,
    customerName: 'Mehta Provisions',
    address: '8, FC Road',
    city: 'Pune, MH 411016',
    weight: '22.3 kg',
    volume: '1.2 m³',
    status: 'completed',
    eta: '09:50 AM',
    lat: 18.5185,
    lng: 73.8417,
  },
  {
    id: 'stop-004',
    stopNumber: 4,
    customerName: 'Sunrise Supermart',
    address: '55, Baner Road',
    city: 'Pune, MH 411045',
    weight: '30.0 kg',
    volume: '1.8 m³',
    status: 'completed',
    eta: '10:30 AM',
    lat: 18.5592,
    lng: 73.7897,
  },
  {
    id: 'stop-005',
    stopNumber: 5,
    customerName: 'Kapoor Industries',
    address: '102, Hinjewadi Phase 1',
    city: 'Pune, MH 411057',
    weight: '18.5 kg',
    volume: '1.1 m³',
    status: 'next',
    eta: '11:15 AM',
    lat: 18.5912,
    lng: 73.7389,
    notes: 'Call on arrival. Gate code: #2847',
  },
  {
    id: 'stop-006',
    stopNumber: 6,
    customerName: 'Patel & Sons',
    address: '33, Wakad',
    city: 'Pune, MH 411057',
    weight: '9.7 kg',
    volume: '0.6 m³',
    status: 'pending',
    eta: '12:00 PM',
    lat: 18.5997,
    lng: 73.7612,
  },
  {
    id: 'stop-007',
    stopNumber: 7,
    customerName: 'Sharma Distributors',
    address: '21, Kothrud',
    city: 'Pune, MH 411038',
    weight: '41.0 kg',
    volume: '2.4 m³',
    status: 'pending',
    eta: '12:45 PM',
    lat: 18.5074,
    lng: 73.8077,
  },
  {
    id: 'stop-008',
    stopNumber: 8,
    customerName: 'GreenLeaf Organics',
    address: '9, Aundh',
    city: 'Pune, MH 411067',
    weight: '12.8 kg',
    volume: '0.7 m³',
    status: 'pending',
    eta: '01:30 PM',
    lat: 18.5589,
    lng: 73.8089,
  },
  {
    id: 'stop-009',
    stopNumber: 9,
    customerName: 'Royal Textiles',
    address: '78, Hadapsar',
    city: 'Pune, MH 411028',
    weight: '25.6 kg',
    volume: '1.5 m³',
    status: 'pending',
    eta: '02:30 PM',
    lat: 18.5018,
    lng: 73.9259,
  },
  {
    id: 'stop-010',
    stopNumber: 10,
    customerName: 'City Mall Retail',
    address: '1, Koregaon Park',
    city: 'Pune, MH 411001',
    weight: '5.3 kg',
    volume: '0.3 m³',
    status: 'pending',
    eta: '03:15 PM',
    lat: 18.5362,
    lng: 73.8938,
  },
]
