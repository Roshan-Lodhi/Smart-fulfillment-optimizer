"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Play, Settings, BarChart3, Zap, Target } from "lucide-react"
import { OptimizationEngine, OptimizationSimulator } from "@/lib/optimization-engine"
import { OptimizationVisualization } from "./optimization-visualization"
import type { Order, Vehicle, OptimizationResult, OptimizationParams } from "@/lib/types"

interface AdvancedOptimizationPanelProps {
  orders: Order[]
  selectedVehicle: Vehicle | null
}

export function AdvancedOptimizationPanel({ orders, selectedVehicle }: AdvancedOptimizationPanelProps) {
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [optimizationResult, setOptimizationResult] = useState<OptimizationResult | null>(null)
  const [scenarioResults, setScenarioResults] = useState<
    Array<{
      scenario: string
      result: OptimizationResult
    }>
  >([])
  const [optimizationParams, setOptimizationParams] = useState<OptimizationParams>({
    vehicleId: "",
    maxWeight: 0,
    maxVolume: 0,
    deliveryDate: new Date(),
    priorityWeights: {
      value: 0.7,
      priority: 0.7,
      timeWindow: 0.6,
    },
  })
  const [optimizationProgress, setOptimizationProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState("")

  useEffect(() => {
    if (selectedVehicle) {
      setOptimizationParams((prev) => ({
        ...prev,
        vehicleId: selectedVehicle.id,
        maxWeight: selectedVehicle.maxWeight,
        maxVolume: selectedVehicle.maxVolume,
      }))
    }
  }, [selectedVehicle])

  useEffect(() => {
    if (orders.length > 0) {
      setOptimizationParams((prev) => ({
        ...prev,
        deliveryDate: new Date(orders[0].deliveryDate),
      }))
    }
  }, [orders])

  const runOptimization = async () => {
    if (!selectedVehicle) return

    setIsOptimizing(true)
    setOptimizationProgress(0)
    setCurrentStep("Initializing optimization...")

    try {
      // Simulate optimization steps with progress
      const steps = [
        { step: "Filtering eligible orders...", progress: 20 },
        { step: "Running knapsack algorithm...", progress: 50 },
        { step: "Optimizing route with TSP...", progress: 80 },
        { step: "Calculating final metrics...", progress: 100 },
      ]

      for (const { step, progress } of steps) {
        setCurrentStep(step)
        setOptimizationProgress(progress)
        await new Promise((resolve) => setTimeout(resolve, 800))
      }

      const result = await OptimizationEngine.optimize(orders, selectedVehicle, optimizationParams)
      setOptimizationResult(result)
      setCurrentStep("Optimization complete!")
    } catch (error) {
      console.error("Optimization failed:", error)
      setCurrentStep("Optimization failed")
    } finally {
      setIsOptimizing(false)
    }
  }

  const runScenarioComparison = async () => {
    if (!selectedVehicle) return

    setIsOptimizing(true)
    setCurrentStep("Running scenario comparison...")

    try {
      const scenarios = OptimizationSimulator.simulateScenarios(orders, selectedVehicle, optimizationParams)
      const results = await Promise.all(
        scenarios.map(async (s) => ({
          scenario: s.scenario,
          result: await s.result,
        })),
      )

      setScenarioResults(results)
      setCurrentStep("Scenario comparison complete!")
    } catch (error) {
      console.error("Scenario comparison failed:", error)
    } finally {
      setIsOptimizing(false)
    }
  }

  if (!selectedVehicle) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Advanced Route Optimization</CardTitle>
          <CardDescription>Select a vehicle to start advanced optimization</CardDescription>
        </CardHeader>
        <CardContent className="text-center py-8">
          <div className="text-muted-foreground">
            Please select a vehicle from the left panel to begin advanced route optimization
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Advanced Route Optimization
          </CardTitle>
          <CardDescription>
            AI-powered optimization using knapsack and TSP algorithms for {selectedVehicle.name}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="single" className="space-y-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="single">Single Optimization</TabsTrigger>
              <TabsTrigger value="scenarios">Scenario Comparison</TabsTrigger>
              <TabsTrigger value="settings">Algorithm Settings</TabsTrigger>
            </TabsList>

            <TabsContent value="single" className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">
                  {orders.length} pending orders • Vehicle capacity: {selectedVehicle.maxWeight} kg,{" "}
                  {selectedVehicle.maxVolume} m³
                </div>
                <Button onClick={runOptimization} disabled={isOptimizing || orders.length === 0}>
                  {isOptimizing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                      Optimizing...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Run Optimization
                    </>
                  )}
                </Button>
              </div>

              {isOptimizing && (
                <Card>
                  <CardContent className="pt-6">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span>{currentStep}</span>
                        <span>{optimizationProgress}%</span>
                      </div>
                      <Progress value={optimizationProgress} className="w-full" />
                    </div>
                  </CardContent>
                </Card>
              )}

              {optimizationResult && (
                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5" />
                        Optimization Results
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="text-center">
                          <div className="text-2xl font-bold text-primary">
                            {optimizationResult.selectedOrders.length}
                          </div>
                          <div className="text-sm text-muted-foreground">Orders Selected</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-green-500">
                            ${optimizationResult.totalValue.toLocaleString()}
                          </div>
                          <div className="text-sm text-muted-foreground">Total Value</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-blue-500">
                            {optimizationResult.utilizationRate.toFixed(1)}%
                          </div>
                          <div className="text-sm text-muted-foreground">Utilization</div>
                        </div>
                        <div className="text-center">
                          <div className="text-2xl font-bold text-orange-500">
                            {optimizationResult.totalDistance.toFixed(1)} km
                          </div>
                          <div className="text-sm text-muted-foreground">Total Distance</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Weight Utilization</span>
                            <span>
                              {optimizationResult.totalWeight.toFixed(1)} / {selectedVehicle.maxWeight} kg
                            </span>
                          </div>
                          <Progress value={(optimizationResult.totalWeight / selectedVehicle.maxWeight) * 100} />
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Volume Utilization</span>
                            <span>
                              {optimizationResult.totalVolume.toFixed(1)} / {selectedVehicle.maxVolume} m³
                            </span>
                          </div>
                          <Progress value={(optimizationResult.totalVolume / selectedVehicle.maxVolume) * 100} />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <OptimizationVisualization result={optimizationResult} />
                </div>
              )}
            </TabsContent>

            <TabsContent value="scenarios" className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="text-sm text-muted-foreground">Compare different optimization strategies</div>
                <Button onClick={runScenarioComparison} disabled={isOptimizing}>
                  {isOptimizing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2"></div>
                      Running...
                    </>
                  ) : (
                    <>
                      <Target className="mr-2 h-4 w-4" />
                      Compare Scenarios
                    </>
                  )}
                </Button>
              </div>

              {scenarioResults.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {scenarioResults.map((scenario, index) => (
                    <Card key={index}>
                      <CardHeader>
                        <CardTitle className="text-lg">{scenario.scenario}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex justify-between text-sm">
                            <span>Orders:</span>
                            <span className="font-medium">{scenario.result.selectedOrders.length}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Value:</span>
                            <span className="font-medium">${scenario.result.totalValue.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Utilization:</span>
                            <span className="font-medium">{scenario.result.utilizationRate.toFixed(1)}%</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Distance:</span>
                            <span className="font-medium">{scenario.result.totalDistance.toFixed(1)} km</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Cost:</span>
                            <span className="font-medium">${scenario.result.estimatedCost.toFixed(2)}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="settings" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Algorithm Parameters
                  </CardTitle>
                  <CardDescription>Fine-tune the optimization algorithm weights</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium">
                        Value Weight: {optimizationParams.priorityWeights.value}
                      </Label>
                      <Slider
                        value={[optimizationParams.priorityWeights.value]}
                        onValueChange={([value]) =>
                          setOptimizationParams((prev) => ({
                            ...prev,
                            priorityWeights: { ...prev.priorityWeights, value },
                          }))
                        }
                        max={1}
                        min={0}
                        step={0.1}
                        className="mt-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Higher values prioritize monetary value of orders
                      </p>
                    </div>

                    <div>
                      <Label className="text-sm font-medium">
                        Priority Weight: {optimizationParams.priorityWeights.priority}
                      </Label>
                      <Slider
                        value={[optimizationParams.priorityWeights.priority]}
                        onValueChange={([priority]) =>
                          setOptimizationParams((prev) => ({
                            ...prev,
                            priorityWeights: { ...prev.priorityWeights, priority },
                          }))
                        }
                        max={1}
                        min={0}
                        step={0.1}
                        className="mt-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Higher values prioritize urgent/high priority orders
                      </p>
                    </div>

                    <div>
                      <Label className="text-sm font-medium">
                        Time Window Weight: {optimizationParams.priorityWeights.timeWindow}
                      </Label>
                      <Slider
                        value={[optimizationParams.priorityWeights.timeWindow]}
                        onValueChange={([timeWindow]) =>
                          setOptimizationParams((prev) => ({
                            ...prev,
                            priorityWeights: { ...prev.priorityWeights, timeWindow },
                          }))
                        }
                        max={1}
                        min={0}
                        step={0.1}
                        className="mt-2"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Higher values prioritize orders with specific time windows
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="deliveryDate">Target Delivery Date</Label>
                      <input
                        id="deliveryDate"
                        type="date"
                        value={optimizationParams.deliveryDate.toISOString().split("T")[0]}
                        onChange={(e) =>
                          setOptimizationParams((prev) => ({
                            ...prev,
                            deliveryDate: new Date(e.target.value),
                          }))
                        }
                        className="w-full mt-1 px-3 py-2 border border-border rounded-md bg-background"
                      />
                    </div>
                    <div>
                      <Label>Algorithm Type</Label>
                      <Select defaultValue="hybrid">
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hybrid">Hybrid (Knapsack + TSP)</SelectItem>
                          <SelectItem value="greedy">Greedy Heuristic</SelectItem>
                          <SelectItem value="genetic">Genetic Algorithm</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  )
}
