"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Truck, Package, Weight } from "lucide-react"
import type { Vehicle } from "@/lib/types"

interface VehicleSelectorProps {
  vehicles: Vehicle[]
  selectedVehicle: Vehicle | null
  onVehicleSelect: (vehicle: Vehicle) => void
}

export function VehicleSelector({ vehicles, selectedVehicle, onVehicleSelect }: VehicleSelectorProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Select Vehicle</CardTitle>
        <CardDescription>Choose a vehicle for route optimization</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {vehicles
          .filter((v) => v.isActive)
          .map((vehicle) => (
            <div
              key={vehicle.id}
              className={`p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                selectedVehicle?.id === vehicle.id
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/50"
              }`}
              onClick={() => onVehicleSelect(vehicle)}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4" />
                  <span className="font-medium">{vehicle.name}</span>
                </div>
                <Badge variant="outline" className="capitalize">
                  {vehicle.type}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Weight className="h-3 w-3" />
                  <span>{vehicle.maxWeight} kg</span>
                </div>
                <div className="flex items-center gap-1">
                  <Package className="h-3 w-3" />
                  <span>{vehicle.maxVolume} m³</span>
                </div>
              </div>

              <div className="mt-2 text-xs text-muted-foreground">Cost: ${vehicle.costPerKm}/km</div>
            </div>
          ))}

        {selectedVehicle && (
          <Button
            variant="outline"
            className="w-full mt-4 bg-transparent"
            onClick={() => onVehicleSelect(selectedVehicle)}
          >
            Optimize Routes for {selectedVehicle.name}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
