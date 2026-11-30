export const popularPlaces = [
  { name: 'Mumbai', admin1: 'Maharashtra', latitude: 19.076, longitude: 72.8777 },
  { name: 'New Delhi', admin1: 'Delhi', latitude: 28.6139, longitude: 77.209 },
  { name: 'Jaipur', admin1: 'Rajasthan', latitude: 26.9124, longitude: 75.7873 },
  { name: 'Bengaluru', admin1: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
  { name: 'Kochi', admin1: 'Kerala', latitude: 9.9312, longitude: 76.2673 },
  { name: 'Manali', admin1: 'Himachal Pradesh', latitude: 32.2396, longitude: 77.1887 },
  { name: 'Varanasi', admin1: 'Uttar Pradesh', latitude: 25.3176, longitude: 82.9739 },
  { name: 'Shillong', admin1: 'Meghalaya', latitude: 25.5788, longitude: 91.8933 },
]

export const weatherLabel = (code) => {
  if (code === 0) return 'Clear sky'
  if ([1, 2].includes(code)) return 'Partly cloudy'
  if (code === 3) return 'Overcast'
  if ([45, 48].includes(code)) return 'Fog'
  if ([51, 53, 55, 56, 57].includes(code)) return 'Drizzle'
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'Rain'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'Snow'
  if ([95, 96, 99].includes(code)) return 'Thunderstorm'
  return 'Variable conditions'
}

export const weatherEmoji = (code, isDay = true) => {
  if ([95, 96, 99].includes(code)) return '⛈️'
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return '🌧️'
  if ([45, 48].includes(code)) return '🌫️'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return '❄️'
  if (code === 0) return isDay ? '☀️' : '🌙'
  if ([1, 2].includes(code)) return isDay ? '🌤️' : '☁️'
  return '☁️'
}

const toPlace = (place) => ({
  name: place.name,
  admin1: place.admin1 || place.admin2 || 'India',
  latitude: Number(place.latitude),
  longitude: Number(place.longitude),
})

async function readApi(path, params) {
  const response = await fetch(`${path}?${params.toString()}`, { headers: { Accept: 'application/json' } })
  let data
  try { data = await response.json() } catch { data = {} }
  if (!response.ok) throw new Error(data.error || 'The weather service could not complete this request.')
  return data
}

export async function searchPlaces(query) {
  const clean = query.trim()
  if (clean.length < 2) return []
  const data = await readApi('/api/places', new URLSearchParams({ q: clean }))
  return (data.results || []).map(toPlace).slice(0, 5)
}

export async function getWeather(place) {
  const data = await readApi('/api/weather', new URLSearchParams({
    lat: place.latitude,
    lon: place.longitude,
    name: place.name,
    admin1: place.admin1 || 'India',
  }))
  if (!data.current || !data.daily?.time?.length) throw new Error('The weather provider returned incomplete data.')
  return {
    ...data,
    updatedAt: new Date(data.updatedAt || data.current.time),
  }
}

export async function getNearbyPlaces(place) {
  return readApi('/api/nearby', new URLSearchParams({
    lat: place.latitude,
    lon: place.longitude,
    name: place.name,
    admin1: place.admin1 || 'India',
  }))
}

export function buildDemoWeather(place) {
  const now = new Date()
  const code = place.name === 'Mumbai' || place.name === 'Kochi' ? 61 : place.name === 'Manali' ? 2 : 1
  const current = {
    temperature_2m: 27,
    apparent_temperature: 29,
    relative_humidity_2m: 68,
    wind_speed_10m: 12,
    visibility: 10000,
    precipitation: 0,
    weather_code: code,
    description: weatherLabel(code),
    is_day: 1,
    time: now.toISOString(),
  }
  const dates = Array.from({ length: 5 }, (_, index) => {
    const date = new Date(now)
    date.setDate(now.getDate() + index)
    return date.toISOString().slice(0, 10)
  })
  const hourlyTimes = Array.from({ length: 24 }, (_, index) => {
    const date = new Date(now)
    date.setHours(now.getHours() + index, 0, 0, 0)
    return date.toISOString()
  })
  return {
    place,
    current,
    hourly: {
      time: hourlyTimes,
      temperature_2m: hourlyTimes.map((_, index) => Math.round(24 + 5 * Math.sin((index - 7) / 24 * Math.PI * 2))),
      precipitation_probability: hourlyTimes.map((_, index) => code === 61 && index >= 10 && index <= 13 ? 60 : 12),
      weather_code: hourlyTimes.map((_, index) => code === 61 && index >= 10 && index <= 13 ? 61 : code === 61 ? 1 : code),
      wind_speed_10m: hourlyTimes.map((_, index) => 14 + (index % 5)),
    },
    daily: {
      time: dates,
      weather_code: dates.map((_, index) => index === 2 ? 61 : code),
      description: dates.map((_, index) => weatherLabel(index === 2 ? 61 : code)),
      temperature_2m_max: dates.map((_, index) => 30 + (index % 3)),
      temperature_2m_min: dates.map((_, index) => 23 + (index % 2)),
      precipitation_probability_max: dates.map((_, index) => index === 2 ? 65 : 15 + index * 3),
      precipitation_sum: dates.map((_, index) => index === 2 ? 8 : 0),
      wind_speed_10m_max: dates.map((_, index) => 14 + index),
    },
    units: { temperature_2m: '°C', apparent_temperature: '°C', relative_humidity_2m: '%', wind_speed_10m: 'km/h', visibility: 'm' },
    source: 'Sample data',
    updatedAt: now,
    mode: 'demo',
  }
}

export function recommendations(weather, unit = 'C') {
  const { current } = weather
  const code = current.weather_code
  const temp = current.temperature_2m
  const wind = current.wind_speed_10m
  const rain = current.precipitation ?? 0
  const wet = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code) || rain > 0
  const storm = [95, 96, 99].includes(code)
  const fog = [45, 48].includes(code)
  const hot = temp >= 34
  const cold = temp <= 12
  const windy = wind >= 35
  const shownTemp = Math.round(unit === 'F' ? temp * 9 / 5 + 32 : temp)
  const rules = []
  if (storm) rules.push({ title: 'Keep plans flexible', text: `Severe weather (${current.description || 'storm conditions'}) is reported; consider indoor sightseeing and check local updates before travelling.`, icon: '↗' })
  else if (wet) rules.push({ title: 'Pack an umbrella', text: `${current.description || weatherLabel(code)} conditions or ${rain} mm of current precipitation may affect outdoor plans.`, icon: '☂' })
  if (hot) rules.push({ title: 'Carry water and sun protection', text: `It is ${shownTemp}°${unit}; plan shade breaks and avoid the hottest part of the day.`, icon: '☀' })
  if (cold) rules.push({ title: 'Bring a warm layer', text: `It is ${shownTemp}°${unit}; a light jacket may be comfortable outdoors.`, icon: '❄' })
  if (fog) rules.push({ title: 'Allow extra travel time', text: `${current.description || 'Fog'} is reported and can reduce visibility on roads.`, icon: '≋' })
  if (windy) rules.push({ title: 'Check exposed activities', text: `Wind is around ${Math.round(wind)} km/h; check conditions before coastal or high-elevation outings.`, icon: '≈' })
  if (!rules.length) rules.push({ title: 'Good window for sightseeing', text: `${weatherLabel(code)} conditions and ${shownTemp}°${unit} may suit outdoor plans. Carry water and check the forecast again before leaving.`, icon: '✓' })
  const indoor = wet || storm || fog || hot || windy
  return {
    suitability: storm || windy ? 'Plan with care' : wet || fog || hot ? 'Mixed conditions' : 'Looks pleasant',
    suitabilityText: storm ? 'Consider a flexible, indoor-first day.' : wet || fog || hot || windy ? 'Choose timing and activities around conditions.' : 'Outdoor sightseeing may be comfortable.',
    rules,
    activity: indoor ? 'Try a museum, gallery, local food walk under cover, or a covered market.' : 'A city walk, garden visit, or outdoor landmark could fit the current conditions.',
  }
}

export function findOutdoorWindow(hourly) {
  if (!hourly?.time || hourly.time.length < 3) return null
  const rainCodes = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99])
  const candidates = []
  for (let start = 0; start <= hourly.time.length - 3; start += 1) {
    const indexes = [start, start + 1, start + 2]
    const valid = indexes.every((index) => {
      const temp = hourly.temperature_2m?.[index]
      const rain = hourly.precipitation_probability?.[index]
      const wind = hourly.wind_speed_10m?.[index]
      const code = hourly.weather_code?.[index]
      return Number.isFinite(temp) && temp >= 18 && temp <= 32
        && Number.isFinite(rain) && rain <= 30
        && Number.isFinite(wind) && wind <= 30
        && Number.isFinite(code) && !rainCodes.has(code) && ![45, 48].includes(code)
    })
    if (!valid) continue
    const average = (values) => indexes.reduce((sum, index) => sum + values[index], 0) / indexes.length
    const rain = average(hourly.precipitation_probability)
    const wind = average(hourly.wind_speed_10m)
    const temperature = average(hourly.temperature_2m)
    candidates.push({
      start: hourly.time[start],
      end: new Date(new Date(hourly.time[start + 2]).getTime() + 60 * 60 * 1000).toISOString(),
      temperature: Math.round(temperature),
      rain: Math.round(rain),
      wind: Math.round(wind),
      score: rain + wind + Math.abs(temperature - 25),
    })
  }
  return candidates.sort((a, b) => a.score - b.score)[0] || null
}

