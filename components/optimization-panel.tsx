"use client"

import { AdvancedOptimizationPanel } from "./advanced-optimization-panel"
import type { Order, Vehicle } from "@/lib/types"

interface OptimizationPanelProps {
  orders: Order[]
  selectedVehicle: Vehicle | null
}

export function OptimizationPanel({ orders, selectedVehicle }: OptimizationPanelProps) {
  return <AdvancedOptimizationPanel orders={orders} selectedVehicle={selectedVehicle} />
}
