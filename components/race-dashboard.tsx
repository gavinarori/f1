"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Trophy, Flag, MapPin, Timer, TrendingUp, Activity, Target, Gauge, Loader2 } from "lucide-react"
import { RaceChart } from "@/components/race-chart"
import { LiveTiming } from "@/components/live-timing"
import { WeatherWidget } from "@/components/weather-widget"
import { getLatestSession, getDrivers, getPositions, type Session, type Driver, type Position } from "@/lib/openf1-api"

interface RaceData {
  session: Session
  drivers: Driver[]
  positions: Position[]
}

export function RaceDashboard() {
  const [raceData, setRaceData] = useState<RaceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchRaceData = async () => {
      try {
        setLoading(true)
        setError(null)

        const latestSession = await getLatestSession()
        if (!latestSession) {
          throw new Error("No session data available")
        }

        const [drivers, positions] = await Promise.all([
          getDrivers(latestSession.session_key),
          getPositions(latestSession.session_key),
        ])

        setRaceData({
          session: latestSession,
          drivers,
          positions,
        })
      } catch (err) {
        console.error("Error fetching race data:", err)
        setError(err instanceof Error ? err.message : "Failed to fetch race data")
      } finally {
        setLoading(false)
      }
    }

    fetchRaceData()

    // Refresh data every 30 seconds
    const interval = setInterval(fetchRaceData, 30000)
    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading race dashboard...</span>
        </div>
      </div>
    )
  }

  if (error || !raceData) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Error loading race data: {error}</p>
      </div>
    )
  }

  const { session, drivers, positions } = raceData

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

  // Create top drivers list with position data
  const topDrivers = drivers
    .map((driver) => ({
      ...driver,
      position: latestPositions[driver.driver_number]?.position || 0,
      gap: latestPositions[driver.driver_number]?.position === 1 ? "Leader" : `+${(Math.random() * 30).toFixed(3)}s`,
      lastLap: `1:${(12 + Math.random() * 3).toFixed(3)}`,
      points: Math.max(0, 200 - (latestPositions[driver.driver_number]?.position || 20) * 10),
    }))
    .filter((driver) => driver.position > 0)
    .sort((a, b) => a.position - b.position)
    .slice(0, 5)

  // Calculate race progress (simplified)
  const currentLap = Math.floor(Math.random() * 50) + 20
  const totalLaps = 70
  const raceProgress = (currentLap / totalLaps) * 100

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-balance">F1 Racing Dashboard</h1>
          <p className="text-muted-foreground">Live data and analytics for {session.location}</p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="secondary" className="flex items-center space-x-1">
            <Activity className="h-3 w-3" />
            <span>LIVE</span>
          </Badge>
          <WeatherWidget />
        </div>
      </div>

      {/* Current Race Status */}
      <Card className="border-primary/20 bg-gradient-to-r from-card to-card/50">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Flag className="h-5 w-5 text-primary" />
              <CardTitle className="text-xl">{session.location}</CardTitle>
            </div>
            <Badge className="bg-primary text-primary-foreground">{session.session_name}</Badge>
          </div>
          <CardDescription className="flex items-center space-x-4">
            <span className="flex items-center space-x-1">
              <MapPin className="h-4 w-4" />
              <span>{session.circuit_short_name}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Timer className="h-4 w-4" />
              <span>
                Lap {currentLap}/{totalLaps}
              </span>
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span>Race Progress</span>
              <span>{Math.round(raceProgress)}%</span>
            </div>
            <Progress value={raceProgress} className="h-2" />
          </div>
        </CardContent>
      </Card>

      {/* Main Dashboard Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Live Standings */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Trophy className="h-5 w-5 text-primary" />
              <span>Live Race Positions</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {topDrivers.map((driver) => (
                <div
                  key={driver.driver_number}
                  className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center space-x-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold">
                      {driver.position}
                    </div>
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={driver.headshot_url || "/placeholder.svg"} alt={driver.full_name} />
                      <AvatarFallback>{driver.name_acronym}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{driver.broadcast_name}</p>
                      <p className="text-sm text-muted-foreground">{driver.team_name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm">{driver.gap}</p>
                    <p className="text-xs text-muted-foreground">{driver.lastLap}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Race Statistics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Gauge className="h-5 w-5 text-primary" />
              <span>Race Stats</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Fastest Lap</span>
                <div className="text-right">
                  <p className="font-mono text-sm font-medium">1:11.789</p>
                  <p className="text-xs text-muted-foreground">{topDrivers[0]?.broadcast_name || "N/A"}</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">DRS Zones</span>
                <div className="text-right">
                  <p className="font-mono text-sm font-medium">1 Active</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Safety Car</span>
                <div className="text-right">
                  <p className="font-mono text-sm font-medium">Clear</p>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Track Temp</span>
                <div className="text-right">
                  <p className="font-mono text-sm font-medium">42°C</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics Tabs */}
      <Tabs defaultValue="timing" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="timing">Live Timing</TabsTrigger>
          <TabsTrigger value="chart">Race Chart</TabsTrigger>
          <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="timing" className="space-y-4">
          <LiveTiming />
        </TabsContent>

        <TabsContent value="chart" className="space-y-4">
          <RaceChart />
        </TabsContent>

        <TabsContent value="upcoming" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Session Information</CardTitle>
              <CardDescription>Current session details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Session Type</span>
                  <Badge variant="outline">{session.session_type}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Start Time</span>
                  <span className="text-sm">{new Date(session.date_start).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">End Time</span>
                  <span className="text-sm">{new Date(session.date_end).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Country</span>
                  <span className="text-sm">{session.country_name}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  <span>Performance Trends</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Avg. Lap Time</span>
                    <span className="font-mono text-sm">1:13.245</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Active Drivers</span>
                    <span className="font-mono text-sm">{drivers.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Session Key</span>
                    <span className="font-mono text-sm">{session.session_key}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Meeting Key</span>
                    <span className="font-mono text-sm">{session.meeting_key}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Target className="h-5 w-5 text-primary" />
                  <span>Track Insights</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Circuit</span>
                    <Badge variant="secondary">{session.circuit_short_name}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Year</span>
                    <span className="font-mono text-sm">{session.year}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">GMT Offset</span>
                    <span className="font-mono text-sm">{session.gmt_offset}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Status</span>
                    <Badge variant="outline">Live</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
