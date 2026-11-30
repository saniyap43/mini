const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const CACHE_TTL_MS = 10 * 60 * 1000
const cache = new Map()

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

async function cached(key, load) {
  const entry = cache.get(key)
  if (entry && entry.expiresAt > Date.now()) return entry.value
  const pending = load()
  cache.set(key, { value: pending, expiresAt: Number.POSITIVE_INFINITY })
  try {
    const value = await pending
    cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS })
    if (cache.size > 200) {
      for (const [cacheKey, valueEntry] of cache) {
        if (valueEntry.expiresAt <= Date.now()) cache.delete(cacheKey)
      }
    }
    return value
  } catch (error) {
    cache.delete(key)
    throw error
  }
}

async function providerJson(url) {
  let response
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(9000) })
  } catch (error) {
    if (error.name === 'TimeoutError' || error.name === 'AbortError') {
      throw new ApiError(504, 'The weather provider took too long to respond. Please try again.')
    }
    throw new ApiError(502, 'Could not reach Open-Meteo. Check the server connection and try again.')
  }

  let data
  try { data = await response.json() } catch { data = {} }
  if (!response.ok || data.error) {
    if (response.status === 400) throw new ApiError(400, data.reason || 'The provider could not find data for those request values.')
    if (response.status === 429) throw new ApiError(503, 'The Open-Meteo request limit was reached. Wait a little and try again.')
    throw new ApiError(502, 'Open-Meteo could not return weather data just now. Please try again.')
  }
  return data
}

export async function findIndianPlaces(query) {
  const clean = query.trim()
  if (clean.length < 2 || clean.length > 80) {
    throw new ApiError(400, 'Enter a city or destination name between 2 and 80 characters.')
  }
  const url = new URL(GEOCODING_URL)
  url.search = new URLSearchParams({ name: clean, count: '7', language: 'en', format: 'json', countryCode: 'IN' })
  const data = await providerJson(url)
  return (data.results || [])
    .filter((place) => place.country_code === 'IN' && Number.isFinite(Number(place.latitude)) && Number.isFinite(Number(place.longitude)))
    .map((place) => ({
      name: place.name,
      admin1: place.admin1 || place.admin2 || 'India',
      latitude: Number(place.latitude),
      longitude: Number(place.longitude),
    }))
}

function currentVisibility(data) {
  const times = data.hourly?.time || []
  const visibility = data.hourly?.visibility || []
  const currentTime = new Date(data.current?.time || Date.now()).getTime()
  let closestIndex = -1
  let closestDistance = Number.POSITIVE_INFINITY
  times.forEach((time, index) => {
    const distance = Math.abs(new Date(time).getTime() - currentTime)
    if (distance < closestDistance) { closestDistance = distance; closestIndex = index }
  })
  return closestIndex >= 0 ? visibility[closestIndex] : undefined
}

function nextDayForecast(data) {
  const hourly = data.hourly
  if (!hourly?.time?.length) return { time: [], temperature_2m: [], precipitation_probability: [], weather_code: [], wind_speed_10m: [] }
  const currentTime = new Date(data.current.time).getTime()
  let start = hourly.time.findIndex((time) => new Date(time).getTime() >= currentTime)
  if (start < 0) start = 0
  const end = start + 24
  return {
    time: hourly.time.slice(start, end),
    temperature_2m: (hourly.temperature_2m || []).slice(start, end),
    precipitation_probability: (hourly.precipitation_probability || []).slice(start, end),
    weather_code: (hourly.weather_code || []).slice(start, end),
    wind_speed_10m: (hourly.wind_speed_10m || []).slice(start, end),
  }
}

function validateWeather(data) {
  return Number.isFinite(data.current?.temperature_2m)
    && Number.isFinite(data.current?.apparent_temperature)
    && Number.isFinite(data.current?.relative_humidity_2m)
    && Number.isFinite(data.current?.wind_speed_10m)
    && Number.isFinite(data.current?.weather_code)
    && Array.isArray(data.daily?.time)
    && data.daily.time.length > 0
}

export async function getLocationWeather({ latitude, longitude, name, admin1 }) {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90 || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new ApiError(400, 'The selected location has invalid coordinates. Search for a city and select a result.')
  }
  const cacheKey = `weather:${latitude.toFixed(3)}:${longitude.toFixed(3)}:${String(name || '')}:${String(admin1 || '')}`
  return cached(cacheKey, async () => {
    const url = new URL(FORECAST_URL)
    url.search = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
      hourly: 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m,visibility',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max',
      forecast_days: '7',
      temperature_unit: 'celsius',
      wind_speed_unit: 'kmh',
      timezone: 'auto',
    })
    const data = await providerJson(url)
    if (!validateWeather(data)) throw new ApiError(502, 'Open-Meteo returned incomplete weather data. Please try again.')

    const current = { ...data.current, visibility: currentVisibility(data) }
    return {
      place: {
        name: String(name || 'Selected location').slice(0, 80),
        admin1: String(admin1 || 'India').slice(0, 80),
        latitude,
        longitude,
      },
      current,
      hourly: nextDayForecast(data),
      daily: data.daily,
      units: data.current_units,
      source: 'Open-Meteo',
      updatedAt: current.time,
      mode: 'live',
      forecastNote: 'Open-Meteo estimate for the next seven days.',
    }
  })
}
