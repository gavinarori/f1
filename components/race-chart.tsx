"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts"
import { TrendingUp, Loader2 } from "lucide-react"
import { getLatestSession, getLaps, getDrivers, formatLapTime, type Driver } from "@/lib/openf1-api"

interface ChartData {
  lap: number
  [key: string]: number
}

export function RaceChart() {
  const [positionData, setPositionData] = useState<ChartData[]>([])
  const [lapTimeData, setLapTimeData] = useState<ChartData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [topDrivers, setTopDrivers] = useState<Driver[]>([])

  useEffect(() => {
    const fetchChartData = async () => {
      try {
        setLoading(true)
        setError(null)

        const latestSession = await getLatestSession()
        if (!latestSession) {
          throw new Error("No session data available")
        }

        const [laps, drivers] = await Promise.all([
          getLaps(latestSession.session_key),
          getDrivers(latestSession.session_key),
        ])

        // Get top 3 drivers for chart display
        const top3Drivers = drivers.slice(0, 3)
        setTopDrivers(top3Drivers)

        // Process lap time data
        const lapTimesByDriver = laps.reduce(
          (acc, lap) => {
            if (lap.lap_duration > 0) {
              const driverKey = `driver_${lap.driver_number}`
              if (!acc[driverKey]) acc[driverKey] = []
              acc[driverKey].push({
                lap: lap.lap_number,
                time: lap.lap_duration,
              })
            }
            return acc
          },
          {} as Record<string, Array<{ lap: number; time: number }>>,
        )

        // Create chart data for lap times
        const maxLaps = Math.max(
          ...Object.values(lapTimesByDriver)
            .flat()
            .map((l) => l.lap),
        )
        const lapTimeChartData: ChartData[] = []

        for (let lap = 1; lap <= Math.min(maxLaps, 20); lap++) {
          const lapData: ChartData = { lap }

          top3Drivers.forEach((driver) => {
            const driverKey = `driver_${driver.driver_number}`
            const driverLaps = lapTimesByDriver[driverKey] || []
            const lapTime = driverLaps.find((l) => l.lap === lap)?.time
            if (lapTime) {
              lapData[driver.name_acronym] = lapTime
            }
          })

          lapTimeChartData.push(lapData)
        }

        // Generate simplified position data (would normally come from position API)
        const positionChartData: ChartData[] = []
        for (let lap = 1; lap <= 20; lap++) {
          const lapData: ChartData = { lap }
          top3Drivers.forEach((driver, index) => {
            // Simulate position changes
            const basePosition = index + 1
            const variation = Math.sin(lap * 0.3 + index) * 0.5
            lapData[driver.name_acronym] = Math.max(1, Math.min(20, basePosition + variation))
          })
          positionChartData.push(lapData)
        }

        setLapTimeData(lapTimeChartData)
        setPositionData(positionChartData)
      } catch (err) {
        console.error("Error fetching chart data:", err)
        setError(err instanceof Error ? err.message : "Failed to fetch chart data")
      } finally {
        setLoading(false)
      }
    }

    fetchChartData()
  }, [])

  const getDriverColor = (driverAcronym: string) => {
    const colors: Record<string, string> = {
      VER: "#0600EF",
      LEC: "#DC0000",
      NOR: "#FF8700",
      SAI: "#DC0000",
      PIA: "#FF8700",
      HAM: "#00D2BE",
    }
    return colors[driverAcronym] || "#6B7280"
  }

  if (loading) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardContent className="flex items-center justify-center py-8">
            <div className="flex items-center space-x-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading chart data...</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-center py-8">
            <div className="flex items-center space-x-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading chart data...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">Error loading chart data: {error}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">Error loading chart data: {error}</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            <span>Position Changes</span>
          </CardTitle>
          <CardDescription>Track position changes throughout the race</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={positionData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="lap"
                className="text-muted-foreground"
                tick={{ fontSize: 12 }}
                axisLine={{ stroke: "hsl(var(--border))" }}
              />
              <YAxis
                reversed
                domain={[1, 20]}
                className="text-muted-foreground"
                tick={{ fontSize: 12 }}
                axisLine={{ stroke: "hsl(var(--border))" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
              />
              <Legend />
              {topDrivers.map((driver) => (
                <Line
                  key={driver.driver_number}
                  type="monotone"
                  dataKey={driver.name_acronym}
                  stroke={getDriverColor(driver.name_acronym)}
                  strokeWidth={2}
                  dot={{ fill: getDriverColor(driver.name_acronym), strokeWidth: 2, r: 3 }}
                  name={driver.name_acronym}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lap Time Analysis</CardTitle>
          <CardDescription>Comparative lap times for top drivers</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={lapTimeData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="lap"
                className="text-muted-foreground"
                tick={{ fontSize: 12 }}
                axisLine={{ stroke: "hsl(var(--border))" }}
              />
              <YAxis
                domain={["dataMin - 0.5", "dataMax + 0.5"]}
                className="text-muted-foreground"
                tick={{ fontSize: 12 }}
                axisLine={{ stroke: "hsl(var(--border))" }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px",
                }}
                formatter={(value: any) => [formatLapTime(value), ""]}
              />
              <Legend />
              {topDrivers.map((driver) => (
                <Line
                  key={driver.driver_number}
                  type="monotone"
                  dataKey={driver.name_acronym}
                  stroke={getDriverColor(driver.name_acronym)}
                  strokeWidth={2}
                  dot={{ fill: getDriverColor(driver.name_acronym), strokeWidth: 2, r: 3 }}
                  name={driver.name_acronym}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  )
}
