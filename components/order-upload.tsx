"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Upload, Plus, FileText } from "lucide-react"
import { mockCustomers } from "@/lib/database"
import type { Order } from "@/lib/types"

interface OrderUploadProps {
  onOrdersUploaded: (orders: Order[]) => void
}

export function OrderUpload({ onOrdersUploaded }: OrderUploadProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [uploadMethod, setUploadMethod] = useState<"manual" | "csv">("manual")
  const [formData, setFormData] = useState({
    orderNumber: "",
    customerId: "",
    weight: "",
    volume: "",
    value: "",
    priority: "medium" as const,
    deliveryDate: "",
    timeWindowStart: "",
    timeWindowEnd: "",
    specialInstructions: "",
  })

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const newOrder: Order = {
      id: `order-${Date.now()}`,
      organizationId: "org-1",
      customerId: formData.customerId,
      orderNumber: formData.orderNumber,
      weight: Number.parseFloat(formData.weight),
      volume: Number.parseFloat(formData.volume),
      value: Number.parseFloat(formData.value),
      priority: formData.priority,
      status: "pending",
      deliveryDate: new Date(formData.deliveryDate),
      timeWindow:
        formData.timeWindowStart && formData.timeWindowEnd
          ? {
              start: formData.timeWindowStart,
              end: formData.timeWindowEnd,
            }
          : undefined,
      specialInstructions: formData.specialInstructions || undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
      customer: mockCustomers.find((c) => c.id === formData.customerId),
    }

    onOrdersUploaded([newOrder])
    setIsOpen(false)
    setFormData({
      orderNumber: "",
      customerId: "",
      weight: "",
      volume: "",
      value: "",
      priority: "medium",
      deliveryDate: "",
      timeWindowStart: "",
      timeWindowEnd: "",
      specialInstructions: "",
    })
  }

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const csv = event.target?.result as string
      const lines = csv.split("\n")
      const headers = lines[0].split(",").map((h) => h.trim())

      const orders: Order[] = []
      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(",").map((v) => v.trim())
        if (values.length < headers.length) continue

        const order: Order = {
          id: `order-${Date.now()}-${i}`,
          organizationId: "org-1",
          customerId: mockCustomers[0].id, // Default to first customer for demo
          orderNumber: values[0] || `ORD-${Date.now()}-${i}`,
          weight: Number.parseFloat(values[1]) || 0,
          volume: Number.parseFloat(values[2]) || 0,
          value: Number.parseFloat(values[3]) || 0,
          priority: (values[4] as any) || "medium",
          status: "pending",
          deliveryDate: new Date(values[5] || Date.now()),
          specialInstructions: values[6] || undefined,
          createdAt: new Date(),
          updatedAt: new Date(),
          customer: mockCustomers[0],
        }
        orders.push(order)
      }

      onOrdersUploaded(orders)
      setIsOpen(false)
    }
    reader.readAsText(file)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Orders
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Orders</DialogTitle>
          <DialogDescription>Add orders manually or upload from CSV file</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Upload Method Selection */}
          <div className="flex gap-4">
            <Button
              variant={uploadMethod === "manual" ? "default" : "outline"}
              onClick={() => setUploadMethod("manual")}
              className="flex-1"
            >
              <Plus className="mr-2 h-4 w-4" />
              Manual Entry
            </Button>
            <Button
              variant={uploadMethod === "csv" ? "default" : "outline"}
              onClick={() => setUploadMethod("csv")}
              className="flex-1"
            >
              <Upload className="mr-2 h-4 w-4" />
              CSV Upload
            </Button>
          </div>

          {uploadMethod === "manual" ? (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="orderNumber">Order Number</Label>
                  <Input
                    id="orderNumber"
                    value={formData.orderNumber}
                    onChange={(e) => setFormData({ ...formData, orderNumber: e.target.value })}
                    placeholder="ORD-2024-001"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="customer">Customer</Label>
                  <Select
                    value={formData.customerId}
                    onValueChange={(value) => setFormData({ ...formData, customerId: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {mockCustomers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    step="0.1"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="volume">Volume (m³)</Label>
                  <Input
                    id="volume"
                    type="number"
                    step="0.1"
                    value={formData.volume}
                    onChange={(e) => setFormData({ ...formData, volume: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="value">Value ($)</Label>
                  <Input
                    id="value"
                    type="number"
                    step="0.01"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="deliveryDate">Delivery Date</Label>
                  <Input
                    id="deliveryDate"
                    type="date"
                    value={formData.deliveryDate}
                    onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="timeWindowStart">Time Window Start</Label>
                  <Input
                    id="timeWindowStart"
                    type="time"
                    value={formData.timeWindowStart}
                    onChange={(e) => setFormData({ ...formData, timeWindowStart: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="timeWindowEnd">Time Window End</Label>
                  <Input
                    id="timeWindowEnd"
                    type="time"
                    value={formData.timeWindowEnd}
                    onChange={(e) => setFormData({ ...formData, timeWindowEnd: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="specialInstructions">Special Instructions</Label>
                <Textarea
                  id="specialInstructions"
                  value={formData.specialInstructions}
                  onChange={(e) => setFormData({ ...formData, specialInstructions: e.target.value })}
                  placeholder="Any special delivery instructions..."
                />
              </div>

              <Button type="submit" className="w-full">
                Add Order
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                <Label htmlFor="csvFile" className="cursor-pointer">
                  <span className="text-lg font-medium">Upload CSV File</span>
                  <p className="text-sm text-muted-foreground mt-2">Click to select or drag and drop your CSV file</p>
                </Label>
                <Input id="csvFile" type="file" accept=".csv" onChange={handleCSVUpload} className="hidden" />
              </div>

              <div className="text-sm text-muted-foreground">
                <p className="font-medium mb-2">CSV Format:</p>
                <code className="bg-muted p-2 rounded text-xs block">
                  Order Number, Weight(kg), Volume(m³), Value($), Priority, Delivery Date, Instructions
                </code>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
