// OpenF1 API utility functions for fetching real Formula 1 data
const OPENF1_BASE_URL = "https://api.openf1.org/v1"

export interface Driver {
  broadcast_name: string
  country_code: string
  driver_number: number
  first_name: string
  full_name: string
  headshot_url: string
  last_name: string
  meeting_key: number
  name_acronym: string
  session_key: number
  team_colour: string
  team_name: string
}

export interface Session {
  circuit_key: number
  circuit_short_name: string
  country_code: string
  country_name: string
  date_end: string
  date_start: string
  gmt_offset: string
  location: string
  meeting_key: number
  session_key: number
  session_name: string
  session_type: string
  year: number
}

export interface Position {
  date: string
  driver_number: number
  meeting_key: number
  position: number
  session_key: number
}

export interface CarData {
  brake: number
  date: string
  driver_number: number
  drs: number
  meeting_key: number
  n_gear: number
  rpm: number
  session_key: number
  speed: number
  throttle: number
}

export interface Lap {
  date_start: string
  driver_number: number
  duration_sector_1: number
  duration_sector_2: number
  duration_sector_3: number
  i1_speed: number
  i2_speed: number
  is_pit_out_lap: boolean
  lap_duration: number
  lap_number: number
  meeting_key: number
  segments_sector_1: number[]
  segments_sector_2: number[]
  segments_sector_3: number[]
  session_key: number
  st_speed: number
}

export interface PitStop {
  date: string
  driver_number: number
  lap_number: number
  meeting_key: number
  pit_duration: number
  session_key: number
}

export interface TeamRadio {
  date: string
  driver_number: number
  meeting_key: number
  recording_url: string
  session_key: number
}

export interface Weather {
  air_temperature: number
  date: string
  humidity: number
  meeting_key: number
  pressure: number
  rainfall: number
  session_key: number
  track_temperature: number
  wind_direction: number
  wind_speed: number
}

// Utility function to make API requests with error handling
async function fetchFromOpenF1<T>(endpoint: string, params: Record<string, any> = {}): Promise<T[]> {
  const url = new URL(`${OPENF1_BASE_URL}/${endpoint}`)

  // Add query parameters
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.append(key, value.toString())
    }
  })

  try {
    const response = await fetch(url.toString())
    if (!response.ok) {
      throw new Error(`OpenF1 API error: ${response.status} ${response.statusText}`)
    }
    return await response.json()
  } catch (error) {
    console.error("Error fetching from OpenF1 API:", error)
    throw error
  }
}

// Get current or latest session
export async function getLatestSession(): Promise<Session | null> {
  try {
    const sessions = await fetchFromOpenF1<Session>("sessions", {
      year: new Date().getFullYear(),
    })

    // Sort by date and get the most recent
    const sortedSessions = sessions.sort((a, b) => new Date(b.date_start).getTime() - new Date(a.date_start).getTime())

    return sortedSessions[0] || null
  } catch (error) {
    console.error("Error fetching latest session:", error)
    return null
  }
}

// Get drivers for a specific session
export async function getDrivers(sessionKey?: number): Promise<Driver[]> {
  try {
    const params: Record<string, any> = {}
    if (sessionKey) {
      params.session_key = sessionKey
    } else {
      // Get latest session if no session key provided
      const latestSession = await getLatestSession()
      if (latestSession) {
        params.session_key = latestSession.session_key
      }
    }

    return await fetchFromOpenF1<Driver>("drivers", params)
  } catch (error) {
    console.error("Error fetching drivers:", error)
    return []
  }
}

// Get current positions for a session
export async function getPositions(sessionKey: number): Promise<Position[]> {
  try {
    return await fetchFromOpenF1<Position>("position", {
      session_key: sessionKey,
    })
  } catch (error) {
    console.error("Error fetching positions:", error)
    return []
  }
}

// Get lap data for a session
export async function getLaps(sessionKey: number, driverNumber?: number): Promise<Lap[]> {
  try {
    const params: Record<string, any> = { session_key: sessionKey }
    if (driverNumber) {
      params.driver_number = driverNumber
    }

    return await fetchFromOpenF1<Lap>("laps", params)
  } catch (error) {
    console.error("Error fetching laps:", error)
    return []
  }
}

// Get car telemetry data
export async function getCarData(sessionKey: number, driverNumber?: number): Promise<CarData[]> {
  try {
    const params: Record<string, any> = { session_key: sessionKey }
    if (driverNumber) {
      params.driver_number = driverNumber
    }

    return await fetchFromOpenF1<CarData>("car_data", params)
  } catch (error) {
    console.error("Error fetching car data:", error)
    return []
  }
}

// Get pit stops for a session
export async function getPitStops(sessionKey: number): Promise<PitStop[]> {
  try {
    return await fetchFromOpenF1<PitStop>("pit", {
      session_key: sessionKey,
    })
  } catch (error) {
    console.error("Error fetching pit stops:", error)
    return []
  }
}

// Get team radio messages
export async function getTeamRadio(sessionKey: number, driverNumber?: number): Promise<TeamRadio[]> {
  try {
    const params: Record<string, any> = { session_key: sessionKey }
    if (driverNumber) {
      params.driver_number = driverNumber
    }

    return await fetchFromOpenF1<TeamRadio>("team_radio", params)
  } catch (error) {
    console.error("Error fetching team radio:", error)
    return []
  }
}

// Get weather data
export async function getWeather(sessionKey: number): Promise<Weather[]> {
  try {
    return await fetchFromOpenF1<Weather>("weather", {
      session_key: sessionKey,
    })
  } catch (error) {
    console.error("Error fetching weather:", error)
    return []
  }
}

// Get sessions for a specific year or meeting
export async function getSessions(year?: number, meetingKey?: number): Promise<Session[]> {
  try {
    const params: Record<string, any> = {}
    if (year) params.year = year
    if (meetingKey) params.meeting_key = meetingKey

    return await fetchFromOpenF1<Session>("sessions", params)
  } catch (error) {
    console.error("Error fetching sessions:", error)
    return []
  }
}

// Helper function to format lap time from seconds to MM:SS.mmm
export function formatLapTime(seconds: number): string {
  if (!seconds || seconds <= 0) return "--:---.---"

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60

  return `${minutes}:${remainingSeconds.toFixed(3).padStart(6, "0")}`
}

// Helper function to get team color with fallback
export function getTeamColor(teamName: string, fallback = "#6B7280"): string {
  const teamColors: Record<string, string> = {
    "Red Bull Racing": "#0600EF",
    Ferrari: "#DC0000",
    McLaren: "#FF8700",
    Mercedes: "#00D2BE",
    "Aston Martin": "#006F62",
    Alpine: "#0090FF",
    Williams: "#005AFF",
    AlphaTauri: "#2B4562",
    "Alfa Romeo": "#900000",
    Haas: "#FFFFFF",
  }

  return teamColors[teamName] || fallback
}

// Helper function to get country flag URL
export function getFlagUrl(countryCode: string): string {
  return `/flags/${countryCode.toLowerCase()}.png`
}
