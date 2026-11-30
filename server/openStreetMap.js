import { ApiError } from './openMeteo.js'
import { getFamousPlaces } from './famousPlaces.js'

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter'
const CACHE_TTL_MS = 10 * 60 * 1000
const cache = new Map()
const FOOD_AMENITIES = new Set(['restaurant', 'cafe', 'fast_food', 'food_court', 'ice_cream'])

function distanceKm(fromLat, fromLon, toLat, toLon) {
  const radians = (degrees) => degrees * Math.PI / 180
  const deltaLat = radians(toLat - fromLat)
  const deltaLon = radians(toLon - fromLon)
  const a = Math.sin(deltaLat / 2) ** 2
    + Math.cos(radians(fromLat)) * Math.cos(radians(toLat)) * Math.sin(deltaLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

function mapLinks(name, kind, latitude, longitude) {
  const query = `${name}, India`
  const encodedQuery = encodeURIComponent(query)
  return {
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${encodedQuery}`,
    reviewsUrl: kind === 'food' ? `https://www.google.com/maps/search/?api=1&query=${encodedQuery}` : undefined,
    directions: {
      transit: `https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=${encodedQuery}&travelmode=transit`,
      driving: `https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=${encodedQuery}&travelmode=driving`,
      walking: `https://www.google.com/maps/dir/?api=1&origin=${latitude},${longitude}&destination=${encodedQuery}&travelmode=walking`,
    },
  }
}

function normalizeElement(element, latitude, longitude) {
  const tags = element.tags || {}
  const isFood = FOOD_AMENITIES.has(tags.amenity)
  const point = element.type === 'node' ? element : element.center
  if (!point || !Number.isFinite(point.lat) || !Number.isFinite(point.lon)) return null
  const name = tags['name:en'] || tags.name
  if (!name) return null

  const kind = isFood ? 'food' : 'attraction'
  const category = isFood
    ? (tags.cuisine || tags.amenity.replaceAll('_', ' '))
    : (tags.tourism || tags.historic || tags.leisure || tags.natural || tags.amenity || tags.man_made || 'sight')
  return {
    id: `${element.type}/${element.id}`,
    name,
    kind,
    category: category.replaceAll('_', ' '),
    cuisine: tags.cuisine || '',
    distanceKm: Math.round(distanceKm(latitude, longitude, point.lat, point.lon) * 10) / 10,
    ...mapLinks(name, kind, latitude, longitude),
  }
}

export async function findNearbyPlaces(latitude, longitude, placeName = '', admin1 = '') {
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90
    || !Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
    throw new ApiError(400, 'The selected location has invalid coordinates.')
  }

  const destinationKey = `${String(placeName).trim().toLocaleLowerCase('en-IN')}:${String(admin1).trim().toLocaleLowerCase('en-IN')}`
  const key = `nearby:${latitude.toFixed(3)}:${longitude.toFixed(3)}:${destinationKey}`
  const cached = cache.get(key)
  if (cached && cached.expiresAt > Date.now()) return cached.value
  const featured = getFamousPlaces(placeName, admin1, latitude, longitude)

  const lat = latitude.toFixed(5)
  const lon = longitude.toFixed(5)
  const query = `[out:json][timeout:20];(nwr["tourism"~"^(attraction|museum|viewpoint|zoo|aquarium|theme_park|gallery|artwork)$"](around:25000,${lat},${lon});nwr["historic"~"^(monument|castle|memorial|archaeological_site|fort)$"](around:25000,${lat},${lon});nwr["leisure"~"^(park|garden|beach|nature_reserve)$"](around:25000,${lat},${lon});nwr["natural"~"^(beach|cave_entrance|hot_spring|waterfall|peak)$"](around:25000,${lat},${lon});nwr["amenity"="place_of_worship"](around:25000,${lat},${lon});nwr["man_made"~"^(lighthouse|monument|tower)$"](around:25000,${lat},${lon});)->.sights;.sights out center tags 240;(nwr["amenity"~"^(restaurant|cafe|fast_food|food_court|ice_cream)$"](around:8000,${lat},${lon});)->.food;.food out center tags 100;`

  const curatedFallback = () => ({
    attractions: featured,
    foodSpots: [],
    source: 'Curated destination guide',
    notice: 'Live map listings are temporarily unavailable; showing curated highlights.',
  })

  let response
  try {
    response = await fetch(OVERPASS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams({ data: query }),
      signal: AbortSignal.timeout(25000),
    })
  } catch (error) {
    const timeout = error.name === 'TimeoutError' || error.name === 'AbortError'
    if (featured.length) return curatedFallback()
    throw new ApiError(timeout ? 504 : 502, timeout
      ? 'Nearby place search took too long. Please try again.'
      : 'Could not reach OpenStreetMap nearby search. Please try again.')
  }

  if (!response.ok) {
    if (featured.length) return curatedFallback()
    throw new ApiError(response.status === 429 ? 503 : 502, 'Nearby place search is temporarily unavailable. Please try again.')
  }

  let data
  try { data = await response.json() } catch {
    if (featured.length) return curatedFallback()
    throw new ApiError(502, 'Nearby place search returned incomplete data.')
  }
  const places = (data.elements || []).map((element) => normalizeElement(element, latitude, longitude)).filter(Boolean)
  const attractionNames = new Set(places.filter((item) => item.kind === 'attraction').map((item) => item.name.trim().toLocaleLowerCase('en-IN')))
  const attractions = [
    ...places.filter((item) => item.kind === 'attraction'),
    ...featured.filter((item) => !attractionNames.has(item.name.trim().toLocaleLowerCase('en-IN'))),
  ].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 30)
  const foodSpots = places.filter((item) => item.kind === 'food').sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 20)
  const result = { attractions, foodSpots, source: featured.length ? 'OpenStreetMap and curated destination guide' : 'OpenStreetMap' }
  cache.set(key, { value: result, expiresAt: Date.now() + CACHE_TTL_MS })
  if (cache.size > 100) {
    for (const [cacheKey, entry] of cache) if (entry.expiresAt <= Date.now()) cache.delete(cacheKey)
  }
  return result
}
