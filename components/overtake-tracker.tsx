"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowRightLeft, TrendingUp, Zap, Activity } from "lucide-react"
import { getLatestSession, getOvertakes, getDrivers, type Overtake, type Driver } from "@/lib/openf1-api"

interface OvertakeWithDrivers extends Overtake {
  overtaker?: Driver
  overtaken?: Driver
}

export function OvertakeTracker() {
  const [overtakes, setOvertakes] = useState<OvertakeWithDrivers[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [sessionKey, setSessionKey] = useState<number | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const session = await getLatestSession()
        if (!session) return

        setSessionKey(session.session_key)

        const [overtakesData, driversData] = await Promise.all([
          getOvertakes(session.session_key),
          getDrivers(session.session_key),
        ])

        setDrivers(driversData)

        const overtakesWithDrivers = overtakesData.map((overtake) => ({
          ...overtake,
          overtaker: driversData.find((d) => d.driver_number === overtake.driver_number),
          // Note: OpenF1 overtakes endpoint doesn't provide overtaken driver info
          // This would need to be derived from position changes
        }))

        setOvertakes(overtakesWithDrivers)
      } catch (error) {
        console.error("Error fetching overtakes:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
    const interval = setInterval(fetchData, 30000) // Update every 30 seconds

    return () => clearInterval(interval)
  }, [])

  if (loading) {
    return (
      <Card className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm border-gray-700">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <ArrowRightLeft className="h-5 w-5 text-amber-500" />
            <span>Overtake Tracker</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  const recentOvertakes = overtakes.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 10)

  const overtakeStats = {
    total: overtakes.length,
    mostActive:
      drivers.find((d) => {
        const driverOvertakes = overtakes.filter((o) => o.driver_number === d.driver_number)
        return driverOvertakes.length > 0
      })?.broadcast_name || "N/A",
  }

  return (
    <Card className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm border-gray-700">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <ArrowRightLeft className="h-5 w-5 text-amber-500" />
          <span className="text-white">Overtake Tracker</span>
          <Badge variant="outline" className="ml-auto">
            <Activity className="w-3 h-3 mr-1" />
            Live
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Recent Overtakes */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm text-gray-300 flex items-center space-x-2">
            <Zap className="w-4 h-4 text-amber-500" />
            <span>Recent Overtakes</span>
          </h4>

          {recentOvertakes.length > 0 ? (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {recentOvertakes.map((overtake, index) => (
                <div
                  key={index}
                  className="rounded-lg border border-gray-600 bg-gray-800/30 p-4 hover:bg-gray-700/30 transition-all duration-200"
                >
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant="outline" className="text-xs border-amber-500 text-amber-400">
                      {new Date(overtake.date).toLocaleTimeString()}
                    </Badge>
                    <Badge className="text-xs bg-red-600 hover:bg-red-700">Overtake</Badge>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div
                        className="w-1 h-12 rounded-full"
                        style={{ backgroundColor: overtake.overtaker?.team_colour || "#6B7280" }}
                      />
                      <div>
                        <div className="font-medium text-white">
                          {overtake.overtaker?.broadcast_name || `#${overtake.driver_number}`}
                        </div>
                        <div className="text-sm text-gray-400">{overtake.overtaker?.team_name || "Unknown Team"}</div>
                      </div>
                    </div>

                    <ArrowRightLeft className="h-5 w-5 text-amber-500" />

                    <div className="text-right">
                      <div className="text-sm text-gray-400">Position Change</div>
                      <div className="font-mono text-amber-400">Driver #{overtake.driver_number}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-400">
              <ArrowRightLeft className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>No overtakes recorded yet</p>
              <p className="text-sm">Data will appear during active sessions</p>
            </div>
          )}
        </div>

        {/* Overtake Statistics */}
        <div className="space-y-3 pt-4 border-t border-gray-600">
          <h4 className="font-semibold text-sm flex items-center space-x-2 text-gray-300">
            <TrendingUp className="h-4 w-4 text-green-500" />
            <span>Session Statistics</span>
          </h4>

          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 rounded-lg bg-gray-800/50">
              <p className="text-3xl font-bold text-amber-500">{overtakeStats.total}</p>
              <p className="text-xs text-gray-400">Total Overtakes</p>
            </div>
            <div className="text-center p-4 rounded-lg bg-gray-800/50">
              <p className="text-lg font-bold text-white truncate">{overtakeStats.mostActive}</p>
              <p className="text-xs text-gray-400">Most Active</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Session Key</span>
              <span className="font-mono text-gray-300">{sessionKey}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Data Source</span>
              <span className="font-medium text-green-400">OpenF1 API</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
