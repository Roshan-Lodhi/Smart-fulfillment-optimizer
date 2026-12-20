"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import type { Vehicle, Order } from "@/lib/types"

interface FleetUtilizationChartProps {
  vehicles: Vehicle[]
  orders: Order[]
}

export function FleetUtilizationChart({ vehicles, orders }: FleetUtilizationChartProps) {
  // Mock utilization data over time
  const utilizationData = [
    { date: "Dec 20", utilization: 65, cost: 450 },
    { date: "Dec 21", utilization: 78, cost: 520 },
    { date: "Dec 22", utilization: 82, cost: 580 },
    { date: "Dec 23", utilization: 71, cost: 490 },
    { date: "Dec 24", utilization: 45, cost: 320 },
    { date: "Dec 25", utilization: 30, cost: 210 },
    { date: "Dec 26", utilization: 88, cost: 620 },
    { date: "Dec 27", utilization: 92, cost: 650 },
  ]

  // Fleet composition data
  const fleetComposition = vehicles.reduce(
    (acc, vehicle) => {
      const existing = acc.find((item) => item.type === vehicle.type)
      if (existing) {
        existing.count += 1
        existing.capacity += vehicle.maxWeight
      } else {
        acc.push({
          type: vehicle.type,
          count: 1,
          capacity: vehicle.maxWeight,
        })
      }
      return acc
    },
    [] as Array<{ type: string; count: number; capacity: number }>,
  )

  const pieData = fleetComposition.map((item, index) => ({
    name: `${item.type} (${item.count})`,
    value: item.count,
    color: ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6"][index % 5],
  }))

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Fleet Utilization Trend</CardTitle>
          <CardDescription>Daily utilization percentage over time</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={utilizationData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="date" className="text-xs fill-muted-foreground" tick={{ fontSize: 12 }} />
              <YAxis className="text-xs fill-muted-foreground" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
                formatter={(value, name) => [
                  `${value}${name === "utilization" ? "%" : "$"}`,
                  name === "utilization" ? "Utilization" : "Daily Cost",
                ]}
              />
              <Line
                type="monotone"
                dataKey="utilization"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={{ fill: "#3b82f6", strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: "#3b82f6", strokeWidth: 2 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fleet Composition</CardTitle>
          <CardDescription>Vehicle types in your fleet</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={120}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "6px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 space-y-2">
            {pieData.map((item, index) => (
              <div key={index} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="capitalize">{item.name}</span>
                </div>
                <span className="text-muted-foreground">{((item.value / vehicles.length) * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
