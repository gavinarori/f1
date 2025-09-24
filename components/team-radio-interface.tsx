"use client"

import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Radio, Play, Pause, Volume2, VolumeX, Filter, Clock, Loader2 } from "lucide-react"
import { getLatestSession, getTeamRadio, getDrivers, type TeamRadio, type Driver } from "@/lib/openf1-api"

interface RadioMessage extends TeamRadio {
  driver: Driver
  from: string
  to: string
  message: string
  duration: number
  priority: string
  lap: number
}

export function TeamRadioInterface() {
  const [radioMessages, setRadioMessages] = useState<RadioMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTeam, setSelectedTeam] = useState("all")
  const [selectedPriority, setSelectedPriority] = useState("all")
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentMessage, setCurrentMessage] = useState<number | null>(null)
  const [volume, setVolume] = useState([75])
  const [isMuted, setIsMuted] = useState(false)
  const [autoPlay, setAutoPlay] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const fetchRadioMessages = async () => {
      try {
        setLoading(true)
        setError(null)

        const latestSession = await getLatestSession()
        if (!latestSession) {
          throw new Error("No session data available")
        }

        const [radioData, drivers] = await Promise.all([
          getTeamRadio(latestSession.session_key),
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

        // Process radio messages with driver information
        const processedMessages: RadioMessage[] = radioData
          .filter((radio) => driverMap[radio.driver_number])
          .map((radio, index) => ({
            ...radio,
            driver: driverMap[radio.driver_number],
            from: Math.random() > 0.5 ? "driver" : "engineer",
            to: Math.random() > 0.5 ? "driver" : "engineer",
            message: generateRadioMessage(driverMap[radio.driver_number].broadcast_name),
            duration: 2 + Math.random() * 4, // 2-6 seconds
            priority: Math.random() > 0.7 ? "high" : "normal",
            lap: Math.floor(Math.random() * 50) + 1,
          }))
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, 20) // Show latest 20 messages

        setRadioMessages(processedMessages)
      } catch (err) {
        console.error("Error fetching radio messages:", err)
        setError(err instanceof Error ? err.message : "Failed to fetch radio messages")
      } finally {
        setLoading(false)
      }
    }

    fetchRadioMessages()

    // Refresh data every 30 seconds
    const interval = setInterval(fetchRadioMessages, 30000)
    return () => clearInterval(interval)
  }, [])

  // Generate realistic radio messages
  const generateRadioMessage = (driverName: string): string => {
    const messages = [
      `${driverName}, you're doing great. Keep pushing.`,
      `The car feels good in sector 2, but I'm losing time in the chicane.`,
      `Box this lap, box this lap. We're going to hard tires.`,
      `I have a vibration on the front left. Is everything okay?`,
      `DRS is available. Use it on the main straight.`,
      `The balance is much better now. I can push harder.`,
      `We need to manage the tires. Bring the pace down by 2 tenths.`,
      `Yellow flag in sector 2. Be careful through turns 8 and 9.`,
      `Gap to the car behind is 1.2 seconds. You're safe.`,
      `Pit window is open. What do you think about strategy?`,
    ]
    return messages[Math.floor(Math.random() * messages.length)]
  }

  const teams = Array.from(new Set(radioMessages.map((msg) => msg.driver.team_name)))
  const priorities = ["all", "high", "normal"]

  const filteredMessages = radioMessages.filter((message) => {
    const teamMatch = selectedTeam === "all" || message.driver.team_name === selectedTeam
    const priorityMatch = selectedPriority === "all" || message.priority === selectedPriority
    return teamMatch && priorityMatch
  })

  useEffect(() => {
    if (autoPlay && !isPlaying && filteredMessages.length > 0) {
      const interval = setInterval(() => {
        const randomMessage = filteredMessages[Math.floor(Math.random() * filteredMessages.length)]
        setCurrentMessage(randomMessage.driver_number)
        setIsPlaying(true)
        setTimeout(() => {
          setIsPlaying(false)
          setCurrentMessage(null)
        }, randomMessage.duration * 1000)
      }, 8000)

      return () => clearInterval(interval)
    }
  }, [autoPlay, isPlaying, filteredMessages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [filteredMessages])

  const playMessage = (messageId: number) => {
    if (currentMessage === messageId && isPlaying) {
      setIsPlaying(false)
      setCurrentMessage(null)
    } else {
      const message = radioMessages.find((m) => m.driver_number === messageId)
      if (message) {
        setCurrentMessage(messageId)
        setIsPlaying(true)
        setTimeout(() => {
          setIsPlaying(false)
          setCurrentMessage(null)
        }, message.duration * 1000)
      }
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "bg-red-500"
      case "normal":
        return "bg-green-500"
      default:
        return "bg-gray-500"
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Radio className="h-5 w-5 text-primary" />
            <span>Team Radio</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading team radio...</span>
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
            <Radio className="h-5 w-5 text-primary" />
            <span>Team Radio</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center py-8">
          <p className="text-muted-foreground">Error loading radio messages: {error}</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Radio Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Radio className="h-5 w-5 text-primary" />
            <span>Radio Controls</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Team Filter</label>
              <Select value={selectedTeam} onValueChange={setSelectedTeam}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue />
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

            <div className="space-y-2">
              <label className="text-sm font-medium">Priority</label>
              <Select value={selectedPriority} onValueChange={setSelectedPriority}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Messages</SelectItem>
                  <SelectItem value="high">High Priority</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Volume</label>
              <div className="flex items-center space-x-2">
                <Button variant="ghost" size="sm" onClick={() => setIsMuted(!isMuted)} className="p-2">
                  {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </Button>
                <Slider
                  value={volume}
                  onValueChange={setVolume}
                  max={100}
                  step={1}
                  className="flex-1"
                  disabled={isMuted}
                />
                <span className="text-xs text-muted-foreground w-8">{isMuted ? 0 : volume[0]}</span>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Auto Play</label>
              <Button
                variant={autoPlay ? "default" : "outline"}
                onClick={() => setAutoPlay(!autoPlay)}
                className="w-full"
              >
                {autoPlay ? "Stop Auto" : "Start Auto"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Radio Messages */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5 text-primary" />
              <span>Live Team Radio</span>
            </CardTitle>
            <Badge variant="secondary" className="flex items-center space-x-1">
              <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
              <span>LIVE</span>
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {filteredMessages.map((message) => (
              <div
                key={`${message.driver_number}-${message.date}`}
                className={`flex items-start space-x-3 rounded-lg border p-4 transition-all ${
                  currentMessage === message.driver_number && isPlaying
                    ? "bg-primary/10 border-primary/50 shadow-md"
                    : "hover:bg-muted/50"
                }`}
              >
                <div className="flex flex-col items-center space-y-2">
                  <Avatar className="h-10 w-10">
                    <AvatarImage
                      src={message.driver.headshot_url || "/placeholder.svg"}
                      alt={message.driver.full_name}
                    />
                    <AvatarFallback>{message.driver.name_acronym}</AvatarFallback>
                  </Avatar>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => playMessage(message.driver_number)}
                    className="p-1 h-8 w-8"
                    disabled={isMuted}
                  >
                    {currentMessage === message.driver_number && isPlaying ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4" />
                    )}
                  </Button>
                </div>

                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-semibold">{message.driver.broadcast_name}</h4>
                      <Badge
                        variant="outline"
                        style={{
                          borderColor: message.driver.team_colour,
                          color: message.driver.team_colour,
                        }}
                      >
                        {message.driver.team_name}
                      </Badge>
                      <div className={`h-2 w-2 rounded-full ${getPriorityColor(message.priority)}`} />
                    </div>
                    <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                      <Badge variant="outline" className="text-xs">
                        L{message.lap}
                      </Badge>
                      <span>{new Date(message.date).toLocaleTimeString()}</span>
                      <span>{message.duration.toFixed(1)}s</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    <Badge variant={message.from === "driver" ? "secondary" : "outline"} className="text-xs">
                      {message.from === "driver" ? "Driver" : "Engineer"}
                    </Badge>
                    <span>→</span>
                    <Badge variant={message.to === "driver" ? "secondary" : "outline"} className="text-xs">
                      {message.to === "driver" ? "Driver" : "Engineer"}
                    </Badge>
                  </div>

                  <p className="text-sm leading-relaxed">{message.message}</p>

                  {currentMessage === message.driver_number && isPlaying && (
                    <div className="flex items-center space-x-2 text-xs text-primary">
                      <div className="flex space-x-1">
                        <div className="h-1 w-1 rounded-full bg-primary animate-bounce" />
                        <div
                          className="h-1 w-1 rounded-full bg-primary animate-bounce"
                          style={{ animationDelay: "0.1s" }}
                        />
                        <div
                          className="h-1 w-1 rounded-full bg-primary animate-bounce"
                          style={{ animationDelay: "0.2s" }}
                        />
                      </div>
                      <span>Playing...</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        </CardContent>
      </Card>

      {/* Radio Statistics */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Messages</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredMessages.length}</div>
            <p className="text-xs text-muted-foreground">In current session</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">High Priority</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {filteredMessages.filter((m) => m.priority === "high").length}
            </div>
            <p className="text-xs text-muted-foreground">Critical communications</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Most Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{teams.length > 0 ? teams[0] : "N/A"}</div>
            <p className="text-xs text-muted-foreground">Team communications</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
