"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Route, Clock, DollarSign, MapPin, Package } from "lucide-react"
import type { OptimizationResult } from "@/lib/types"

interface OptimizationVisualizationProps {
  result: OptimizationResult
}

export function OptimizationVisualization({ result }: OptimizationVisualizationProps) {
  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-500/10 text-red-500 border-red-500/20"
      case "high":
        return "bg-orange-500/10 text-orange-500 border-orange-500/20"
      case "medium":
        return "bg-blue-500/10 text-blue-500 border-blue-500/20"
      case "low":
        return "bg-gray-500/10 text-gray-500 border-gray-500/20"
      default:
        return "bg-gray-500/10 text-gray-500 border-gray-500/20"
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Route className="h-5 w-5" />
            Optimized Route Visualization
          </CardTitle>
          <CardDescription>Step-by-step delivery route with estimated times and distances</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Depot Start */}
            <div className="flex items-center gap-4 p-4 rounded-lg border-2 border-dashed border-primary/30 bg-primary/5">
              <div className="flex-shrink-0 w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">
                START
              </div>
              <div className="flex-1">
                <div className="font-medium text-primary">Warehouse Depot</div>
                <div className="text-sm text-muted-foreground">123 Warehouse St, Business District</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium">Departure</div>
                <div className="text-xs text-muted-foreground">{formatTime(new Date(Date.now() + 30 * 60 * 1000))}</div>
              </div>
            </div>

            {/* Route Stops */}
            {result.route.map((stop, index) => (
              <div key={stop.id}>
                <div className="flex items-center gap-4 p-4 rounded-lg border hover:border-primary/50 transition-colors">
                  <div className="flex-shrink-0 w-10 h-10 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-sm font-bold">
                    {stop.sequence}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium">{stop.order?.customer?.name}</span>
                      <Badge className={getPriorityColor(stop.order?.priority || "medium")} variant="outline">
                        {stop.order?.priority?.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {stop.order?.customer?.address.split(",")[0]}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                      <Package className="h-3 w-3" />
                      {stop.order?.orderNumber} • {stop.order?.weight} kg • ${stop.order?.value}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium">ETA: {formatTime(stop.estimatedArrival)}</div>
                    <div className="text-xs text-muted-foreground">
                      {stop.order?.timeWindow
                        ? `Window: ${stop.order.timeWindow.start}-${stop.order.timeWindow.end}`
                        : "Flexible timing"}
                    </div>
                  </div>
                </div>

                {index < result.route.length - 1 && (
                  <div className="flex items-center justify-center py-2">
                    <div className="w-px h-6 bg-border"></div>
                  </div>
                )}
              </div>
            ))}

            {/* Depot Return */}
            <div className="flex items-center gap-4 p-4 rounded-lg border-2 border-dashed border-green-500/30 bg-green-500/5">
              <div className="flex-shrink-0 w-10 h-10 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                END
              </div>
              <div className="flex-1">
                <div className="font-medium text-green-600">Return to Depot</div>
                <div className="text-sm text-muted-foreground">123 Warehouse St, Business District</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium">Arrival</div>
                <div className="text-xs text-muted-foreground">
                  {formatTime(new Date(Date.now() + (result.totalDuration + 30) * 60 * 1000))}
                </div>
              </div>
            </div>
          </div>

          <Separator className="my-6" />

          {/* Route Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <Clock className="h-5 w-5 text-blue-500" />
              <div>
                <div className="text-sm font-medium">Total Duration</div>
                <div className="text-lg font-bold">
                  {Math.floor(result.totalDuration / 60)}h {result.totalDuration % 60}m
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <Route className="h-5 w-5 text-green-500" />
              <div>
                <div className="text-sm font-medium">Total Distance</div>
                <div className="text-lg font-bold">{result.totalDistance.toFixed(1)} km</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
              <DollarSign className="h-5 w-5 text-orange-500" />
              <div>
                <div className="text-sm font-medium">Estimated Cost</div>
                <div className="text-lg font-bold">${result.estimatedCost.toFixed(2)}</div>
              </div>
            </div>
          </div>

          <div className="flex justify-end mt-6">
            <Button>Create Delivery Run</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
