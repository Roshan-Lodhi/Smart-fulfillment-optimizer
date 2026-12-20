"use client"

import type React from "react"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Truck, Plus, Edit, Trash2, Activity, BarChart3, TrendingUp, AlertTriangle } from "lucide-react"
import { VehicleCapacityChart } from "./vehicle-capacity-chart"
import { FleetUtilizationChart } from "./fleet-utilization-chart"
import type { Vehicle, Order } from "@/lib/types"

interface VehicleManagementProps {
  vehicles: Vehicle[]
  orders: Order[]
  onVehicleUpdate: (vehicles: Vehicle[]) => void
}

export function VehicleManagement({ vehicles, orders, onVehicleUpdate }: VehicleManagementProps) {
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    type: "van" as const,
    maxWeight: "",
    maxVolume: "",
    costPerKm: "",
    isActive: true,
  })

  const activeVehicles = vehicles.filter((v) => v.isActive)
  const totalCapacityWeight = activeVehicles.reduce((sum, v) => sum + v.maxWeight, 0)
  const totalCapacityVolume = activeVehicles.reduce((sum, v) => sum + v.maxVolume, 0)
  const pendingOrdersWeight = orders.filter((o) => o.status === "pending").reduce((sum, o) => sum + o.weight, 0)
  const pendingOrdersVolume = orders.filter((o) => o.status === "pending").reduce((sum, o) => sum + o.volume, 0)

  const capacityUtilizationWeight = totalCapacityWeight > 0 ? (pendingOrdersWeight / totalCapacityWeight) * 100 : 0
  const capacityUtilizationVolume = totalCapacityVolume > 0 ? (pendingOrdersVolume / totalCapacityVolume) * 100 : 0

  const handleAddVehicle = (e: React.FormEvent) => {
    e.preventDefault()
    const newVehicle: Vehicle = {
      id: `vehicle-${Date.now()}`,
      organizationId: "org-1",
      name: formData.name,
      type: formData.type,
      maxWeight: Number.parseFloat(formData.maxWeight),
      maxVolume: Number.parseFloat(formData.maxVolume),
      costPerKm: Number.parseFloat(formData.costPerKm),
      isActive: formData.isActive,
      createdAt: new Date(),
      updatedAt: new Date(),
    }
    onVehicleUpdate([...vehicles, newVehicle])
    setIsAddDialogOpen(false)
    resetForm()
  }

  const handleEditVehicle = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedVehicle) return

    const updatedVehicle: Vehicle = {
      ...selectedVehicle,
      name: formData.name,
      type: formData.type,
      maxWeight: Number.parseFloat(formData.maxWeight),
      maxVolume: Number.parseFloat(formData.maxVolume),
      costPerKm: Number.parseFloat(formData.costPerKm),
      isActive: formData.isActive,
      updatedAt: new Date(),
    }

    const updatedVehicles = vehicles.map((v) => (v.id === selectedVehicle.id ? updatedVehicle : v))
    onVehicleUpdate(updatedVehicles)
    setIsEditDialogOpen(false)
    setSelectedVehicle(null)
    resetForm()
  }

  const handleDeleteVehicle = (vehicleId: string) => {
    const updatedVehicles = vehicles.filter((v) => v.id !== vehicleId)
    onVehicleUpdate(updatedVehicles)
  }

  const openEditDialog = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle)
    setFormData({
      name: vehicle.name,
      type: vehicle.type,
      maxWeight: vehicle.maxWeight.toString(),
      maxVolume: vehicle.maxVolume.toString(),
      costPerKm: vehicle.costPerKm.toString(),
      isActive: vehicle.isActive,
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      type: "van",
      maxWeight: "",
      maxVolume: "",
      costPerKm: "",
      isActive: true,
    })
  }

  const getVehicleTypeIcon = (type: string) => {
    switch (type) {
      case "truck":
        return "🚛"
      case "van":
        return "🚐"
      case "bike":
        return "🚲"
      case "car":
        return "🚗"
      default:
        return "🚛"
    }
  }

  const getCapacityStatus = (utilization: number) => {
    if (utilization > 90) return { color: "text-red-500", status: "Critical" }
    if (utilization > 70) return { color: "text-orange-500", status: "High" }
    if (utilization > 50) return { color: "text-yellow-500", status: "Medium" }
    return { color: "text-green-500", status: "Good" }
  }

  const weightStatus = getCapacityStatus(capacityUtilizationWeight)
  const volumeStatus = getCapacityStatus(capacityUtilizationVolume)

  return (
    <div className="space-y-6">
      {/* Fleet Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Vehicles</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vehicles.length}</div>
            <p className="text-xs text-muted-foreground">{activeVehicles.length} active</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weight Capacity</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCapacityWeight.toLocaleString()} kg</div>
            <p className={`text-xs ${weightStatus.color}`}>{capacityUtilizationWeight.toFixed(1)}% utilized</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Volume Capacity</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCapacityVolume.toFixed(1)} m³</div>
            <p className={`text-xs ${volumeStatus.color}`}>{capacityUtilizationVolume.toFixed(1)}% utilized</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Cost/km</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              $
              {activeVehicles.length > 0
                ? (activeVehicles.reduce((sum, v) => sum + v.costPerKm, 0) / activeVehicles.length).toFixed(2)
                : "0.00"}
            </div>
            <p className="text-xs text-muted-foreground">Fleet average</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="fleet" className="space-y-6">
        <div className="flex items-center justify-between">
          <TabsList className="grid w-full max-w-md grid-cols-3">
            <TabsTrigger value="fleet">Fleet Management</TabsTrigger>
            <TabsTrigger value="capacity">Capacity Planning</TabsTrigger>
            <TabsTrigger value="analytics">Fleet Analytics</TabsTrigger>
          </TabsList>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Vehicle
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Vehicle</DialogTitle>
                <DialogDescription>Add a new vehicle to your fleet</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleAddVehicle} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Vehicle Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Van Alpha"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="type">Vehicle Type</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value: any) => setFormData({ ...formData, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="van">Van</SelectItem>
                        <SelectItem value="truck">Truck</SelectItem>
                        <SelectItem value="bike">Bike</SelectItem>
                        <SelectItem value="car">Car</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="maxWeight">Max Weight (kg)</Label>
                    <Input
                      id="maxWeight"
                      type="number"
                      step="0.1"
                      value={formData.maxWeight}
                      onChange={(e) => setFormData({ ...formData, maxWeight: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxVolume">Max Volume (m³)</Label>
                    <Input
                      id="maxVolume"
                      type="number"
                      step="0.1"
                      value={formData.maxVolume}
                      onChange={(e) => setFormData({ ...formData, maxVolume: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="costPerKm">Cost per km ($)</Label>
                  <Input
                    id="costPerKm"
                    type="number"
                    step="0.01"
                    value={formData.costPerKm}
                    onChange={(e) => setFormData({ ...formData, costPerKm: e.target.value })}
                    required
                  />
                </div>
                <Button type="submit" className="w-full">
                  Add Vehicle
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <TabsContent value="fleet" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Fleet Overview</CardTitle>
              <CardDescription>Manage your delivery vehicles</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vehicles.map((vehicle) => (
                  <Card key={vehicle.id} className="border-2 hover:border-primary/50 transition-colors">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl">{getVehicleTypeIcon(vehicle.type)}</span>
                          <div>
                            <CardTitle className="text-lg">{vehicle.name}</CardTitle>
                            <CardDescription className="capitalize">{vehicle.type}</CardDescription>
                          </div>
                        </div>
                        <Badge variant={vehicle.isActive ? "default" : "secondary"}>
                          {vehicle.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Weight Capacity:</span>
                            <span className="font-medium">{vehicle.maxWeight} kg</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Volume Capacity:</span>
                            <span className="font-medium">{vehicle.maxVolume} m³</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">Cost per km:</span>
                            <span className="font-medium">${vehicle.costPerKm}</span>
                          </div>
                        </div>

                        <div className="flex gap-2 pt-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openEditDialog(vehicle)}
                            className="flex-1"
                          >
                            <Edit className="mr-1 h-3 w-3" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDeleteVehicle(vehicle.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="capacity" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Capacity Utilization</CardTitle>
                <CardDescription>Current fleet capacity vs pending orders</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Weight Utilization</span>
                    <span className={`text-sm font-medium ${weightStatus.color}`}>{weightStatus.status}</span>
                  </div>
                  <Progress value={capacityUtilizationWeight} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{pendingOrdersWeight.toFixed(1)} kg pending</span>
                    <span>{totalCapacityWeight.toFixed(1)} kg capacity</span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">Volume Utilization</span>
                    <span className={`text-sm font-medium ${volumeStatus.color}`}>{volumeStatus.status}</span>
                  </div>
                  <Progress value={capacityUtilizationVolume} className="h-2" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{pendingOrdersVolume.toFixed(1)} m³ pending</span>
                    <span>{totalCapacityVolume.toFixed(1)} m³ capacity</span>
                  </div>
                </div>

                {(capacityUtilizationWeight > 90 || capacityUtilizationVolume > 90) && (
                  <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    <span className="text-sm text-red-500">Capacity critical - consider adding more vehicles</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <VehicleCapacityChart vehicles={activeVehicles} />
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <FleetUtilizationChart vehicles={vehicles} orders={orders} />
        </TabsContent>
      </Tabs>

      {/* Edit Vehicle Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Vehicle</DialogTitle>
            <DialogDescription>Update vehicle information</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditVehicle} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-name">Vehicle Name</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-type">Vehicle Type</Label>
                <Select value={formData.type} onValueChange={(value: any) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="van">Van</SelectItem>
                    <SelectItem value="truck">Truck</SelectItem>
                    <SelectItem value="bike">Bike</SelectItem>
                    <SelectItem value="car">Car</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-maxWeight">Max Weight (kg)</Label>
                <Input
                  id="edit-maxWeight"
                  type="number"
                  step="0.1"
                  value={formData.maxWeight}
                  onChange={(e) => setFormData({ ...formData, maxWeight: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-maxVolume">Max Volume (m³)</Label>
                <Input
                  id="edit-maxVolume"
                  type="number"
                  step="0.1"
                  value={formData.maxVolume}
                  onChange={(e) => setFormData({ ...formData, maxVolume: e.target.value })}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="edit-costPerKm">Cost per km ($)</Label>
              <Input
                id="edit-costPerKm"
                type="number"
                step="0.01"
                value={formData.costPerKm}
                onChange={(e) => setFormData({ ...formData, costPerKm: e.target.value })}
                required
              />
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="edit-isActive"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded border-border"
              />
              <Label htmlFor="edit-isActive">Vehicle is active</Label>
            </div>
            <Button type="submit" className="w-full">
              Update Vehicle
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
