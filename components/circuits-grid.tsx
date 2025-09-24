"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Filter, MapPin, Flag } from "lucide-react"
import { CircuitModal } from "@/components/circuit-modal"
import { getCurrentSeasonMeetings, getSessions, type Meeting, type Session } from "@/lib/openf1-api"

interface CircuitWithSessions extends Meeting {
  sessions?: Session[]
  upcomingSession?: Session
  lastSession?: Session
}

export function CircuitsGrid() {
  const [circuits, setCircuits] = useState<CircuitWithSessions[]>([])
  const [selectedCircuit, setSelectedCircuit] = useState<CircuitWithSessions | null>(null)
  const [searchTerm, setSearchTerm] = useState("")
  const [countryFilter, setCountryFilter] = useState("all")
  const [sortBy, setSortBy] = useState("date")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const meetings = await getCurrentSeasonMeetings()

        // Get sessions for each meeting
        const circuitsWithSessions = await Promise.all(
          meetings.map(async (meeting) => {
            try {
              const sessions = await getSessions(undefined, meeting.meeting_key)
              const now = new Date()

              const upcomingSession = sessions
                .filter((s) => new Date(s.date_start) > now)
                .sort((a, b) => new Date(a.date_start).getTime() - new Date(b.date_start).getTime())[0]

              const lastSession = sessions
                .filter((s) => new Date(s.date_end) < now)
                .sort((a, b) => new Date(b.date_end).getTime() - new Date(a.date_end).getTime())[0]

              return {
                ...meeting,
                sessions,
                upcomingSession,
                lastSession,
              }
            } catch (error) {
              console.error(`Error fetching sessions for meeting ${meeting.meeting_key}:`, error)
              return meeting
            }
          }),
        )

        setCircuits(circuitsWithSessions)
      } catch (error) {
        console.error("Error fetching circuits:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const countries = Array.from(new Set(circuits.map((circuit) => circuit.country_name)))

  const filteredCircuits = circuits
    .filter((circuit) => {
      const matchesSearch =
        circuit.meeting_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        circuit.circuit_short_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        circuit.location.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesCountry = countryFilter === "all" || circuit.country_name === countryFilter
      return matchesSearch && matchesCountry
    })
    .sort((a, b) => {
      switch (sortBy) {
        case "date":
          return new Date(a.date_start).getTime() - new Date(b.date_start).getTime()
        case "name":
          return a.meeting_name.localeCompare(b.meeting_name)
        case "country":
          return a.country_name.localeCompare(b.country_name)
        default:
          return 0
      }
    })

  const getCircuitStatus = (circuit: CircuitWithSessions) => {
    const now = new Date()
    const raceStart = new Date(circuit.date_start)

    if (circuit.upcomingSession) {
      const sessionStart = new Date(circuit.upcomingSession.date_start)
      if (sessionStart > now) {
        return { status: "upcoming", color: "bg-blue-500", text: "Upcoming" }
      }
    }

    if (circuit.lastSession) {
      const sessionEnd = new Date(circuit.lastSession.date_end)
      const daysSince = Math.floor((now.getTime() - sessionEnd.getTime()) / (1000 * 60 * 60 * 24))
      if (daysSince < 7) {
        return { status: "recent", color: "bg-green-500", text: "Recent" }
      }
    }

    return { status: "scheduled", color: "bg-gray-500", text: "Scheduled" }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-center py-12">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-white text-lg">Loading F1 Calendar...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-red-500 to-amber-500 bg-clip-text text-transparent">
            F1 {new Date().getFullYear()} Calendar
          </h2>
          <p className="text-gray-400">Real-time circuit information powered by OpenF1</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
          <div className="flex flex-col space-y-2 md:flex-row md:items-center md:space-x-4 md:space-y-0">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <Input
                placeholder="Search circuits..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64 bg-gray-800/50 border-gray-600 text-white"
              />
            </div>
            <Select value={countryFilter} onValueChange={setCountryFilter}>
              <SelectTrigger className="w-48 bg-gray-800/50 border-gray-600 text-white">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by country" />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-600">
                <SelectItem value="all">All Countries</SelectItem>
                {countries.map((country) => (
                  <SelectItem key={country} value={country}>
                    {country}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-48 bg-gray-800/50 border-gray-600 text-white">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-600">
              <SelectItem value="date">Race Date</SelectItem>
              <SelectItem value="name">Circuit Name</SelectItem>
              <SelectItem value="country">Country</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Circuits Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCircuits.map((circuit) => {
            const status = getCircuitStatus(circuit)

            return (
              <Card
                key={circuit.meeting_key}
                className="group cursor-pointer transition-all hover:shadow-xl hover:scale-[1.02] bg-gradient-to-br from-gray-900/50 to-gray-800/50 backdrop-blur-sm border-gray-700 hover:border-red-500/50"
                onClick={() => setSelectedCircuit(circuit)}
              >
                <CardHeader className="pb-4">
                  <div className="aspect-video rounded-lg overflow-hidden mb-4 bg-gradient-to-br from-gray-800 to-gray-900">
                    <img
                      src={`/.jpg?height=200&width=400&query=${circuit.circuit_short_name} F1 circuit`}
                      alt={circuit.circuit_short_name}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg text-white">{circuit.meeting_name}</CardTitle>
                      <div className="flex items-center space-x-2 mt-1">
                        <img
                          src={`/flags/${circuit.country_code.toLowerCase()}.png`}
                          alt={`${circuit.country_name} flag`}
                          className="h-4 w-6 rounded object-cover"
                          onError={(e) => {
                            e.currentTarget.src = "/diverse-flags.png"
                          }}
                        />
                        <span className="text-sm text-gray-400">
                          {circuit.location}, {circuit.country_name}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className={`h-2 w-2 rounded-full ${status.color}`} />
                      <Badge variant="outline" className="text-xs border-gray-600 text-gray-300">
                        {status.text}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400">Circuit</span>
                        <span className="font-mono text-sm font-medium text-white">{circuit.circuit_short_name}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400">Year</span>
                        <span className="font-mono text-sm font-medium text-white">{circuit.year}</span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400">Sessions</span>
                        <span className="font-mono text-sm font-medium text-white">
                          {circuit.sessions?.length || 0}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400">Key</span>
                        <span className="font-mono text-sm font-medium text-white">{circuit.meeting_key}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-400">Race Weekend</span>
                      <span className="font-mono text-sm font-medium text-white">
                        {new Date(circuit.date_start).toLocaleDateString()}
                      </span>
                    </div>
                    {circuit.upcomingSession && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-400">Next Session</span>
                        <span className="text-blue-400">{circuit.upcomingSession.session_name}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-gray-600">
                    <div className="flex items-center space-x-4 text-xs text-gray-400">
                      <span className="flex items-center space-x-1">
                        <MapPin className="h-3 w-3" />
                        <span>{circuit.location}</span>
                      </span>
                    </div>
                    <Button variant="ghost" size="sm" className="text-xs text-gray-300 hover:text-white">
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {filteredCircuits.length === 0 && (
          <div className="text-center py-12">
            <Flag className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <p className="text-gray-400 text-lg">No circuits found</p>
            <p className="text-gray-500 text-sm">Try adjusting your search or filters</p>
          </div>
        )}
      </div>

      {selectedCircuit && <CircuitModal circuit={selectedCircuit} onClose={() => setSelectedCircuit(null)} />}
    </>
  )
}
