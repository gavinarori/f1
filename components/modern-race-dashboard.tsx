"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  getLatestSession,
  getComprehensiveRaceData,
  formatLapTime,
  getTeamColor,
  getTyreCompoundColor,
  formatRaceControlMessage,
  type Driver,
  type Position,
  type Interval,
  type RaceControl,
  type Stint,
  type PitStop,
} from "@/lib/openf1-api"
import { Trophy, Clock, Flag, Gauge, MapPin, AlertTriangle, Timer, Fuel } from "lucide-react"

interface RaceData {
  drivers: Driver[]
  positions: Position[]
  intervals: Interval[]
  raceControl: RaceControl[]
  stints: Stint[]
  pitStops: PitStop[]
}

export default function ModernRaceDashboard() {
  const [raceData, setRaceData] = useState<RaceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [sessionKey, setSessionKey] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState("live-timing")

  useEffect(() => {
    const fetchData = async () => {
      try {
        const session = await getLatestSession()
        if (!session) return

        setSessionKey(session.session_key)
        const data = await getComprehensiveRaceData(session.session_key)

        if (data) {
          setRaceData({
            drivers: data.drivers,
            positions: data.positions,
            intervals: data.intervals,
            raceControl: data.raceControl,
            stints: data.stints,
            pitStops: data.pitStops,
          })
        }
      } catch (error) {
        console.error("Error fetching race data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 10000) // Update every 10 seconds

    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-white text-xl font-semibold">Loading Race Data...</p>
        </div>
      </div>
    )
  }

  if (!raceData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertTriangle className="w-16 h-16 text-amber-500 mx-auto" />
          <p className="text-white text-xl font-semibold">No Race Data Available</p>
        </div>
      </div>
    )
  }

  const currentPositions = raceData.positions.sort((a, b) => a.position - b.position).slice(0, 20)

  const latestIntervals = raceData.intervals.reduce(
    (acc, interval) => {
      if (!acc[interval.driver_number] || new Date(interval.date) > new Date(acc[interval.driver_number].date)) {
        acc[interval.driver_number] = interval
      }
      return acc
    },
    {} as Record<number, any>,
  )

  const recentRaceControl = raceData.raceControl
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10)

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black text-white">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-amber-500 bg-clip-text text-transparent">
                F1 Live Dashboard
              </h1>
              <p className="text-gray-400 mt-2">Real-time Formula 1 data powered by OpenF1</p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-400">Live</span>
            </div>
          </div>
        </div>

        {/* Main Dashboard */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-5 bg-gray-800/50 backdrop-blur-sm">
            <TabsTrigger value="live-timing" className="flex items-center space-x-2">
              <Timer className="w-4 h-4" />
              <span>Live Timing</span>
            </TabsTrigger>
            <TabsTrigger value="race-control" className="flex items-center space-x-2">
              <Flag className="w-4 h-4" />
              <span>Race Control</span>
            </TabsTrigger>
            <TabsTrigger value="pit-strategy" className="flex items-center space-x-2">
              <Fuel className="w-4 h-4" />
              <span>Pit Strategy</span>
            </TabsTrigger>
            <TabsTrigger value="telemetry" className="flex items-center space-x-2">
              <Gauge className="w-4 h-4" />
              <span>Telemetry</span>
            </TabsTrigger>
            <TabsTrigger value="track-map" className="flex items-center space-x-2">
              <MapPin className="w-4 h-4" />
              <span>Track Map</span>
            </TabsTrigger>
          </TabsList>

          {/* Live Timing Tab */}
          <TabsContent value="live-timing" className="space-y-6">
            <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <span>Current Positions</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {currentPositions.map((pos) => {
                    const driver = raceData.drivers.find((d) => d.driver_number === pos.driver_number)
                    const interval = latestIntervals[pos.driver_number]

                    if (!driver) return null

                    return (
                      <div
                        key={pos.driver_number}
                        className="flex items-center justify-between p-4 rounded-lg bg-gray-700/50 hover:bg-gray-700/70 transition-all duration-200"
                      >
                        <div className="flex items-center space-x-4">
                          <div className="flex items-center space-x-3">
                            <div
                              className="w-1 h-12 rounded-full"
                              style={{ backgroundColor: driver.team_colour || getTeamColor(driver.team_name) }}
                            />
                            <div className="text-center">
                              <div className="text-2xl font-bold text-white">{pos.position}</div>
                            </div>
                          </div>

                          <div>
                            <div className="font-semibold text-lg">{driver.broadcast_name}</div>
                            <div className="text-sm text-gray-400">{driver.team_name}</div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-lg font-mono">
                            {interval ? (
                              pos.position === 1 ? (
                                <span className="text-green-400">LEADER</span>
                              ) : (
                                <span className="text-amber-400">+{interval.gap_to_leader?.toFixed(3)}s</span>
                              )
                            ) : (
                              <span className="text-gray-500">--</span>
                            )}
                          </div>
                          <div className="text-sm text-gray-400">#{driver.driver_number}</div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Race Control Tab */}
          <TabsContent value="race-control" className="space-y-6">
            <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Flag className="w-5 h-5 text-red-500" />
                  <span>Race Control Messages</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {recentRaceControl.map((message, index) => (
                    <div key={index} className="p-4 rounded-lg bg-gray-700/50 border-l-4 border-red-500">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="font-medium text-white mb-1">{formatRaceControlMessage(message)}</div>
                          <div className="flex items-center space-x-4 text-sm text-gray-400">
                            <span>{message.category}</span>
                            <span>{message.flag}</span>
                            <span>{new Date(message.date).toLocaleTimeString()}</span>
                          </div>
                        </div>
                        <Badge variant={message.flag === "YELLOW" ? "destructive" : "secondary"} className="ml-2">
                          {message.flag}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pit Strategy Tab */}
          <TabsContent value="pit-strategy" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Fuel className="w-5 h-5 text-blue-500" />
                    <span>Tyre Strategies</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {raceData.drivers.slice(0, 10).map((driver) => {
                      const driverStints = raceData.stints.filter((s) => s.driver_number === driver.driver_number)
                      const currentStint = driverStints[driverStints.length - 1]

                      return (
                        <div
                          key={driver.driver_number}
                          className="flex items-center justify-between p-3 rounded-lg bg-gray-700/30"
                        >
                          <div className="flex items-center space-x-3">
                            <div
                              className="w-1 h-8 rounded-full"
                              style={{ backgroundColor: driver.team_colour || getTeamColor(driver.team_name) }}
                            />
                            <div>
                              <div className="font-medium">{driver.name_acronym}</div>
                              <div className="text-sm text-gray-400">#{driver.driver_number}</div>
                            </div>
                          </div>

                          {currentStint && (
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-4 h-4 rounded-full border-2 border-white"
                                style={{ backgroundColor: getTyreCompoundColor(currentStint.compound) }}
                              />
                              <span className="text-sm font-medium">{currentStint.compound}</span>
                              <span className="text-xs text-gray-400">{currentStint.tyre_age_at_start} laps</span>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Clock className="w-5 h-5 text-green-500" />
                    <span>Recent Pit Stops</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {raceData.pitStops
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .slice(0, 8)
                      .map((pitStop, index) => {
                        const driver = raceData.drivers.find((d) => d.driver_number === pitStop.driver_number)

                        return (
                          <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-gray-700/30">
                            <div className="flex items-center space-x-3">
                              <div
                                className="w-1 h-8 rounded-full"
                                style={{
                                  backgroundColor: driver?.team_colour || getTeamColor(driver?.team_name || ""),
                                }}
                              />
                              <div>
                                <div className="font-medium">{driver?.name_acronym || `#${pitStop.driver_number}`}</div>
                                <div className="text-sm text-gray-400">Lap {pitStop.lap_number}</div>
                              </div>
                            </div>

                            <div className="text-right">
                              <div className="font-mono text-lg">
                                {pitStop.pit_duration ? formatLapTime(pitStop.pit_duration) : "--"}
                              </div>
                              <div className="text-xs text-gray-400">{new Date(pitStop.date).toLocaleTimeString()}</div>
                            </div>
                          </div>
                        )
                      })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Telemetry Tab */}
          <TabsContent value="telemetry" className="space-y-6">
            <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Gauge className="w-5 h-5 text-purple-500" />
                  <span>Live Telemetry</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <Gauge className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">Telemetry data will be displayed here</p>
                  <p className="text-sm text-gray-500 mt-2">Real-time car data from OpenF1 API</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Track Map Tab */}
          <TabsContent value="track-map" className="space-y-6">
            <Card className="bg-gray-800/50 backdrop-blur-sm border-gray-700">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <MapPin className="w-5 h-5 text-cyan-500" />
                  <span>Live Track Map</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-12">
                  <MapPin className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-gray-400">Track map with live positions</p>
                  <p className="text-sm text-gray-500 mt-2">Driver locations from OpenF1 API</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
