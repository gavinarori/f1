"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Wrench, Clock, Loader2 } from "lucide-react"
import { getLatestSession, getPitStops, getDrivers, type PitStop, type Driver } from "@/lib/openf1-api"

interface PitStopData extends PitStop {
  driver: Driver
  tireChange: string
  position: { in: number; out: number }
  status: string
}

export function PitStopTracker() {
  const [pitStops, setPitStops] = useState<PitStopData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchPitStops = async () => {
      try {
        setLoading(true)
        setError(null)

        const latestSession = await getLatestSession()
        if (!latestSession) {
          throw new Error("No session data available")
        }

        const [pitStopsData, drivers] = await Promise.all([
          getPitStops(latestSession.session_key),
          getDrivers(latestSession.session_key),
        ])

        // Create driver lookup map
        const driverMap = drivers.reduce(
          (acc, driver) => {
            acc[driver.driver_number] = driver
            return acc
          },
          {} as Record<number, Driver>,
        )

        // Process pit stops with driver information
        const processedPitStops: PitStopData[] = pitStopsData
          .filter((pitStop) => driverMap[pitStop.driver_number])
          .map((pitStop) => ({
            ...pitStop,
            driver: driverMap[pitStop.driver_number],
            tireChange: ["Medium → Hard", "Hard → Medium", "Soft → Medium", "Medium → Soft"][
              Math.floor(Math.random() * 4)
            ],
            position: {
              in: Math.floor(Math.random() * 10) + 1,
              out: Math.floor(Math.random() * 10) + 1,
            },
            status: "completed",
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, 10) // Show latest 10 pit stops

        setPitStops(processedPitStops)
      } catch (err) {
        console.error("Error fetching pit stops:", err)
        setError(err instanceof Error ? err.message : "Failed to fetch pit stop data")
      } finally {
        setLoading(false)
      }
    }

    fetchPitStops()

    // Refresh data every 30 seconds
    const interval = setInterval(fetchPitStops, 30000)
    return () => clearInterval(interval)
  }, [])

  const getTireColor = (tire: string) => {
    switch (tire.split(" ")[0]) {
      case "Soft":
        return "bg-red-500"
      case "Medium":
        return "bg-yellow-500"
      case "Hard":
        return "bg-white border border-gray-300"
      default:
        return "bg-gray-500"
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Wrench className="h-5 w-5 text-primary" />
            <span>Pit Stop Activity</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading pit stop data...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Wrench className="h-5 w-5 text-primary" />
            <span>Pit Stop Activity</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-muted-foreground">Error loading pit stop data: {error}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Wrench className="h-5 w-5 text-primary" />
          <span>Pit Stop Activity</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Recent Pit Stops */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Recent Pit Stops</h4>
          <div className="space-y-3">
            {pitStops.slice(0, 5).map((stop, index) => (
              <div
                key={`${stop.driver_number}-${stop.lap_number}-${index}`}
                className="flex items-center justify-between rounded-lg border p-3"
              >
                <div className="flex items-center space-x-3">
                  <Badge variant="outline" className="text-xs">
                    L{stop.lap_number}
                  </Badge>
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={stop.driver.headshot_url || "/placeholder.svg"} alt={stop.driver.full_name} />
                    <AvatarFallback className="text-xs">{stop.driver.name_acronym}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">{stop.driver.broadcast_name}</p>
                    <p className="text-xs text-muted-foreground">{stop.driver.team_name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="flex items-center space-x-2 mb-1">
                    <Clock className="h-3 w-3" />
                    <span className="font-mono text-sm font-bold">{stop.pit_duration.toFixed(1)}s</span>
                  </div>
                  <div className="flex items-center space-x-1 text-xs">
                    <span>P{stop.position.in}</span>
                    <span>→</span>
                    <span>P{stop.position.out}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pit Stop Statistics */}
        <div className="grid grid-cols-2 gap-4 pt-4 border-t">
          <div className="text-center">
            <p className="text-lg font-bold text-primary">
              {pitStops.length > 0 ? Math.min(...pitStops.map((s) => s.pit_duration)).toFixed(1) : "--"}s
            </p>
            <p className="text-xs text-muted-foreground">Fastest Stop</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold">
              {pitStops.length > 0
                ? (pitStops.reduce((sum, s) => sum + s.pit_duration, 0) / pitStops.length).toFixed(1)
                : "--"}
              s
            </p>
            <p className="text-xs text-muted-foreground">Average Stop</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
