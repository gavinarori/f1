"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Trophy, Calendar, Search, Filter, Loader2 } from "lucide-react"
import { DriverModal } from "@/components/driver-modal"
import { getDrivers, getLatestSession, getFlagUrl, getTeamColor, type Driver } from "@/lib/openf1-api"

// Extended driver interface with additional stats
interface ExtendedDriver extends Driver {
  points: number
  wins: number
  podiums: number
  poles: number
  fastestLaps: number
  championships: number
  age: number
  debut: number
  bio: string
  careerStats: {
    races: number
    wins: number
    podiums: number
    poles: number
    fastestLaps: number
    points: number
  }
}

export function DriversGrid() {
  const [drivers, setDrivers] = useState<ExtendedDriver[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedDriver, setSelectedDriver] = useState<ExtendedDriver | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [teamFilter, setTeamFilter] = useState("all")
  const [sortBy, setSortBy] = useState("points")

  useEffect(() => {
    const fetchDrivers = async () => {
      try {
        setLoading(true)
        setError(null)

        const latestSession = await getLatestSession()
        if (!latestSession) {
          throw new Error("No session data available")
        }

        const apiDrivers = await getDrivers(latestSession.session_key)

        // Enhance driver data with additional stats (would normally come from additional API calls or database)
        const enhancedDrivers: ExtendedDriver[] = apiDrivers.map((driver, index) => ({
          ...driver,
          points: Math.max(0, 200 - index * 15 + Math.floor(Math.random() * 20)), // Simulated points
          wins: Math.floor(Math.random() * 8),
          podiums: Math.floor(Math.random() * 15),
          poles: Math.floor(Math.random() * 10),
          fastestLaps: Math.floor(Math.random() * 5),
          championships: driver.full_name.includes("Hamilton") ? 7 : driver.full_name.includes("Verstappen") ? 3 : 0,
          age: 20 + Math.floor(Math.random() * 20),
          debut: 2010 + Math.floor(Math.random() * 14),
          bio: `Professional Formula 1 driver competing for ${driver.team_name}.`,
          careerStats: {
            races: 50 + Math.floor(Math.random() * 300),
            wins: Math.floor(Math.random() * 100),
            podiums: Math.floor(Math.random() * 200),
            poles: Math.floor(Math.random() * 100),
            fastestLaps: Math.floor(Math.random() * 70),
            points: 500 + Math.floor(Math.random() * 4000),
          },
        }))

        setDrivers(enhancedDrivers)
      } catch (err) {
        console.error("Error fetching drivers:", err)
        setError(err instanceof Error ? err.message : "Failed to fetch drivers")
      } finally {
        setLoading(false)
      }
    }

    fetchDrivers()
  }, [])

  const teams = Array.from(new Set(drivers.map((driver) => driver.team_name)))

  const filteredDrivers = drivers
    .filter((driver) => {
      const matchesSearch = driver.full_name.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesTeam = teamFilter === "all" || driver.team_name === teamFilter
      return matchesSearch && matchesTeam
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "points":
          return b.points - a.points
        case "wins":
          return b.wins - a.wins
        case "name":
          return a.full_name.localeCompare(b.full_name)
        default:
          return b.points - a.points
      }
    })

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="flex items-center space-x-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading drivers...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Error loading drivers: {error}</p>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
          <div className="flex flex-col space-y-2 md:flex-row md:items-center md:space-x-4 md:space-y-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search drivers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
              />
            </div>
            <Select value={teamFilter} onValueChange={setTeamFilter}>
              <SelectTrigger className="w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by team" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Teams</SelectItem>
                {teams.map((team) => (
                  <SelectItem key={team} value={team}>
                    {team}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="points">Championship Points</SelectItem>
              <SelectItem value="wins">Race Wins</SelectItem>
              <SelectItem value="name">Name</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Drivers Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredDrivers.map((driver) => (
            <Card
              key={driver.driver_number}
              className="group cursor-pointer transition-all hover:shadow-lg hover:scale-[1.02]"
              onClick={() => setSelectedDriver(driver)}
            >
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={driver.headshot_url || "/placeholder.svg"} alt={driver.full_name} />
                      <AvatarFallback>{driver.name_acronym}</AvatarFallback>
                    </Avatar>
                    <div>
                      <h3 className="font-semibold text-lg">{driver.broadcast_name}</h3>
                      <div className="flex items-center space-x-2">
                        <img
                          src={getFlagUrl(driver.country_code) || "/placeholder.svg"}
                          alt={`${driver.country_code} flag`}
                          className="h-4 w-6 rounded object-cover"
                          onError={(e) => {
                            e.currentTarget.src = "/placeholder.svg"
                          }}
                        />
                        <span className="text-sm text-muted-foreground">{driver.country_code}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-full text-white text-sm font-bold"
                      style={{ backgroundColor: driver.team_colour || getTeamColor(driver.team_name) }}
                    >
                      {driver.driver_number}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Team</span>
                  <Badge
                    variant="outline"
                    style={{
                      borderColor: driver.team_colour || getTeamColor(driver.team_name),
                      color: driver.team_colour || getTeamColor(driver.team_name),
                    }}
                  >
                    {driver.team_name}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Points</span>
                      <span className="font-mono text-sm font-medium">{driver.points}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Wins</span>
                      <span className="font-mono text-sm font-medium">{driver.wins}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Podiums</span>
                      <span className="font-mono text-sm font-medium">{driver.podiums}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">Poles</span>
                      <span className="font-mono text-sm font-medium">{driver.poles}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t">
                  <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                    <span className="flex items-center space-x-1">
                      <Trophy className="h-3 w-3" />
                      <span>{driver.championships} WDC</span>
                    </span>
                    <span className="flex items-center space-x-1">
                      <Calendar className="h-3 w-3" />
                      <span>Since {driver.debut}</span>
                    </span>
                  </div>
                  <Button variant="ghost" size="sm" className="text-xs">
                    View Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {selectedDriver && <DriverModal driver={selectedDriver} onClose={() => setSelectedDriver(null)} />}
    </>
  )
}
