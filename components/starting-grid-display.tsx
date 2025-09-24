"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  getLatestSession,
  getStartingGrid,
  getDrivers,
  getTeamColor,
  type StartingGrid,
  type Driver,
} from "@/lib/openf1-api"
import { Flag, Trophy } from "lucide-react"

interface GridPositionWithDriver extends StartingGrid {
  driver?: Driver
}

export default function StartingGridDisplay() {
  const [gridPositions, setGridPositions] = useState<GridPositionWithDriver[]>([])
  const [drivers, setDrivers] = useState<Driver[]>([])
  const [loading, setLoading] = useState(true)
  const [sessionInfo, setSessionInfo] = useState<any>(null)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const session = await getLatestSession()
        if (!session) return

        setSessionInfo(session)

        const [gridData, driversData] = await Promise.all([
          getStartingGrid(session.session_key),
          getDrivers(session.session_key),
        ])

        setDrivers(driversData)

        // Combine grid positions with driver information
        const gridWithDrivers = gridData
          .map((position) => ({
            ...position,
            driver: driversData.find((d) => d.driver_number === position.driver_number),
          }))
          .sort((a, b) => a.position - b.position)

        setGridPositions(gridWithDrivers)
      } catch (error) {
        console.error("Error fetching starting grid:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <Card className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm border-gray-700">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Flag className="h-5 w-5 text-green-500" />
            <span>Starting Grid</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="w-8 h-8 border-2 border-green-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (gridPositions.length === 0) {
    return (
      <Card className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm border-gray-700">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Flag className="h-5 w-5 text-green-500" />
            <span>Starting Grid</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-400">
            <Flag className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No starting grid data available</p>
            <p className="text-sm">Grid positions will appear before race sessions</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  const getPositionColor = (position: number) => {
    if (position === 1) return "bg-yellow-500"
    if (position <= 3) return "bg-gray-400"
    if (position <= 10) return "bg-green-500"
    return "bg-gray-600"
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm border-gray-700">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Flag className="h-6 w-6 text-green-500" />
              <span className="text-white">Starting Grid</span>
            </CardTitle>
            {sessionInfo && (
              <Badge variant="outline" className="border-green-500 text-green-400">
                {sessionInfo.session_name}
              </Badge>
            )}
          </div>
          {sessionInfo && (
            <p className="text-gray-400 text-sm">
              {sessionInfo.circuit_short_name} • {sessionInfo.location}
            </p>
          )}
        </CardHeader>
      </Card>

      {/* Grid Layout */}
      <div className="grid gap-4">
        {/* Front Row */}
        <div className="text-center mb-4">
          <div className="inline-flex items-center space-x-2 bg-green-500/20 px-4 py-2 rounded-full">
            <Flag className="w-4 h-4 text-green-500" />
            <span className="text-green-400 font-semibold">RACE START</span>
          </div>
        </div>

        {/* Grid Positions */}
        <div className="space-y-2">
          {Array.from({ length: Math.ceil(gridPositions.length / 2) }, (_, rowIndex) => {
            const leftPosition = gridPositions[rowIndex * 2]
            const rightPosition = gridPositions[rowIndex * 2 + 1]

            return (
              <div key={rowIndex} className="grid grid-cols-2 gap-4">
                {/* Left side (odd positions) */}
                {leftPosition && (
                  <Card className="bg-gray-800/50 border-gray-600 hover:bg-gray-700/50 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${getPositionColor(leftPosition.position)}`}
                          >
                            {leftPosition.position}
                          </div>
                          <div
                            className="w-1 h-12 rounded-full"
                            style={{
                              backgroundColor:
                                leftPosition.driver?.team_colour || getTeamColor(leftPosition.driver?.team_name || ""),
                            }}
                          />
                        </div>

                        <div className="flex-1">
                          <div className="font-semibold text-white">
                            {leftPosition.driver?.broadcast_name || `#${leftPosition.driver_number}`}
                          </div>
                          <div className="text-sm text-gray-400">
                            {leftPosition.driver?.team_name || "Unknown Team"}
                          </div>
                          <div className="text-xs text-gray-500">#{leftPosition.driver_number}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Right side (even positions) */}
                {rightPosition && (
                  <Card className="bg-gray-800/50 border-gray-600 hover:bg-gray-700/50 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${getPositionColor(rightPosition.position)}`}
                          >
                            {rightPosition.position}
                          </div>
                          <div
                            className="w-1 h-12 rounded-full"
                            style={{
                              backgroundColor:
                                rightPosition.driver?.team_colour ||
                                getTeamColor(rightPosition.driver?.team_name || ""),
                            }}
                          />
                        </div>

                        <div className="flex-1">
                          <div className="font-semibold text-white">
                            {rightPosition.driver?.broadcast_name || `#${rightPosition.driver_number}`}
                          </div>
                          <div className="text-sm text-gray-400">
                            {rightPosition.driver?.team_name || "Unknown Team"}
                          </div>
                          <div className="text-xs text-gray-500">#{rightPosition.driver_number}</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            )
          })}
        </div>

        {/* Grid Statistics */}
        <Card className="bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm border-gray-700 mt-6">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-white">
              <Trophy className="h-5 w-5 text-amber-500" />
              <span>Grid Statistics</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-500">
                  {gridPositions.find((p) => p.position === 1)?.driver?.name_acronym || "N/A"}
                </div>
                <div className="text-xs text-gray-400">Pole Position</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-white">{gridPositions.length}</div>
                <div className="text-xs text-gray-400">Total Cars</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">
                  {new Set(gridPositions.map((p) => p.driver?.team_name)).size}
                </div>
                <div className="text-xs text-gray-400">Teams</div>
              </div>
              <div className="text-center">
                <div className="text-lg font-bold text-blue-400">OpenF1</div>
                <div className="text-xs text-gray-400">Data Source</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
