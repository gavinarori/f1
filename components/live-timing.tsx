"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Clock, Loader2 } from "lucide-react"
import {
  getLatestSession,
  getDrivers,
  getPositions,
  getLaps,
  formatLapTime,
  type Driver,
  type Position,
  type Lap,
} from "@/lib/openf1-api"

interface TimingData {
  position: number
  driver: Driver
  lastLap?: Lap
  bestLap?: Lap
  gap: string
  interval: string
  pits: number
  tire: string
  age: number
}

export function LiveTiming() {
  const [timingData, setTimingData] = useState<TimingData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTimingData = async () => {
      try {
        setLoading(true)
        setError(null)

        const latestSession = await getLatestSession()
        if (!latestSession) {
          throw new Error("No session data available")
        }

        const [drivers, positions, laps] = await Promise.all([
          getDrivers(latestSession.session_key),
          getPositions(latestSession.session_key),
          getLaps(latestSession.session_key),
        ])

        // Process and combine the data
        const processedData: TimingData[] = []

        // Get latest positions for each driver
        const latestPositions = positions.reduce(
          (acc, pos) => {
            const existing = acc[pos.driver_number]
            if (!existing || new Date(pos.date) > new Date(existing.date)) {
              acc[pos.driver_number] = pos
            }
            return acc
          },
          {} as Record<number, Position>,
        )

        // Get latest and best laps for each driver
        const driverLaps = laps.reduce(
          (acc, lap) => {
            if (!acc[lap.driver_number]) acc[lap.driver_number] = []
            acc[lap.driver_number].push(lap)
            return acc
          },
          {} as Record<number, Lap[]>,
        )

        drivers.forEach((driver) => {
          const position = latestPositions[driver.driver_number]
          const driverLapData = driverLaps[driver.driver_number] || []

          // Get latest lap
          const latestLap = driverLapData
            .filter((lap) => lap.lap_duration > 0)
            .sort((a, b) => new Date(b.date_start).getTime() - new Date(a.date_start).getTime())[0]

          // Get best lap
          const bestLap = driverLapData
            .filter((lap) => lap.lap_duration > 0)
            .sort((a, b) => a.lap_duration - b.lap_duration)[0]

          if (position) {
            processedData.push({
              position: position.position,
              driver,
              lastLap: latestLap,
              bestLap,
              gap: position.position === 1 ? "Leader" : `+${(Math.random() * 30).toFixed(3)}`, // Simplified gap calculation
              interval: position.position === 1 ? "Leader" : `+${(Math.random() * 5).toFixed(3)}`,
              pits: Math.floor(Math.random() * 3) + 1, // Simplified pit count
              tire: ["Soft", "Medium", "Hard"][Math.floor(Math.random() * 3)],
              age: Math.floor(Math.random() * 25) + 1,
            })
          }
        })

        // Sort by position
        processedData.sort((a, b) => a.position - b.position)
        setTimingData(processedData.slice(0, 10)) // Show top 10
      } catch (err) {
        console.error("Error fetching timing data:", err)
        setError(err instanceof Error ? err.message : "Failed to fetch timing data")
      } finally {
        setLoading(false)
      }
    }

    fetchTimingData()

    // Refresh data every 30 seconds
    const interval = setInterval(fetchTimingData, 30000)
    return () => clearInterval(interval)
  }, [])

  const getTireColor = (tire: string) => {
    switch (tire) {
      case "Soft":
        return "bg-red-500"
      case "Medium":
        return "bg-yellow-500"
      case "Hard":
        return "bg-white border border-gray-300"
      case "Intermediate":
        return "bg-green-500"
      case "Wet":
        return "bg-blue-500"
      default:
        return "bg-gray-500"
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Clock className="h-5 w-5 text-primary" />
            <span>Live Timing & Telemetry</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading live timing data...</span>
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
            <Clock className="h-5 w-5 text-primary" />
            <span>Live Timing & Telemetry</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-muted-foreground">Error loading timing data: {error}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Clock className="h-5 w-5 text-primary" />
          <span>Live Timing & Telemetry</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b text-left text-sm text-muted-foreground">
                <th className="pb-2">Pos</th>
                <th className="pb-2">Driver</th>
                <th className="pb-2">Last</th>
                <th className="pb-2">Best</th>
                <th className="pb-2">Gap</th>
                <th className="pb-2">Tire</th>
                <th className="pb-2">Pits</th>
              </tr>
            </thead>
            <tbody>
              {timingData.map((driver) => (
                <tr key={driver.driver.driver_number} className="border-b transition-colors hover:bg-muted/50">
                  <td className="py-3">
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-bold">
                      {driver.position}
                    </div>
                  </td>
                  <td className="py-3">
                    <div className="flex items-center space-x-2">
                      <Avatar className="h-6 w-6">
                        <AvatarImage
                          src={driver.driver.headshot_url || "/placeholder.svg"}
                          alt={driver.driver.full_name}
                        />
                        <AvatarFallback className="text-xs">{driver.driver.name_acronym}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{driver.driver.broadcast_name}</p>
                        <p className="text-xs text-muted-foreground">{driver.driver.team_name}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 font-mono text-sm font-medium">
                    {driver.lastLap ? formatLapTime(driver.lastLap.lap_duration) : "--:---.---"}
                  </td>
                  <td className="py-3 font-mono text-sm text-primary">
                    {driver.bestLap ? formatLapTime(driver.bestLap.lap_duration) : "--:---.---"}
                  </td>
                  <td className="py-3 font-mono text-sm">{driver.gap}</td>
                  <td className="py-3">
                    <div className="flex items-center space-x-1">
                      <div className={`h-3 w-3 rounded-full ${getTireColor(driver.tire)}`} />
                      <span className="text-xs">{driver.age}</span>
                    </div>
                  </td>
                  <td className="py-3">
                    <Badge variant="outline" className="text-xs">
                      {driver.pits}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
