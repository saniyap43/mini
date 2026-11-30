import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowRight, BedDouble, CalendarDays, Check, ChevronDown, CloudSun, Compass, Droplets, ExternalLink, MapPin, Navigation, RefreshCw, Search, ShieldCheck, Star, Sun, Utensils, Wind, X } from 'lucide-react'
import { buildDemoWeather, findOutdoorWindow, getNearbyPlaces, getWeather, popularPlaces, recommendations, searchPlaces, weatherEmoji, weatherLabel } from './weather.js'
import { getDestinationGuide, hotelSearchUrl } from './destinationGuide.js'

const dayName = (date, options = { weekday: 'short' }) => new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', options)
const formatTime = (date) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(date)
const formatDate = (date) => new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(date)
const toF = (value) => value * 9 / 5 + 32
const conditionLabel = (weather, index) => {
  const description = index == null ? weather?.description : weather?.description?.[index]
  return description ? `${description[0].toLocaleUpperCase()}${description.slice(1)}` : weatherLabel(weather?.weather_code?.[index] ?? weather?.weather_code)
}
const favoriteId = (place) => `${place.latitude.toFixed(4)},${place.longitude.toFixed(4)}`
const hourLabel = (time) => new Intl.DateTimeFormat('en-IN', { hour: 'numeric' }).format(new Date(time))
const localDateISO = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
const itinerarySlots = [
  { start: '09:00 AM', end: '11:00 AM', title: 'Breakfast & start', type: 'food' },
  { start: '11:00 AM', end: '01:00 PM', title: 'Morning outing', type: 'attraction' },
  { start: '01:00 PM', end: '03:00 PM', title: 'Lunch break', type: 'food' },
  { start: '03:00 PM', end: '05:00 PM', title: 'Afternoon outing', type: 'attraction' },
  { start: '05:00 PM', end: '07:00 PM', title: 'Tea & downtime', type: 'break' },
  { start: '07:00 PM', end: '09:00 PM', title: 'Evening outing', type: 'attraction' },
  { start: '09:00 PM', end: '10:00 PM', title: 'Dinner & return', type: 'food' },
]

function App() {
  const [place, setPlace] = useState(popularPlaces[0])
  const [weather, setWeather] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [searchError, setSearchError] = useState('')
  const [searching, setSearching] = useState(false)
  const [demo, setDemo] = useState(import.meta.env.VITE_DEMO_MODE === 'true')
  const [unit, setUnit] = useState('C')
  const [comparison, setComparison] = useState([popularPlaces[1], popularPlaces[4]])
  const [compareData, setCompareData] = useState([])
  const [compareLoading, setCompareLoading] = useState(false)
  const [nearby, setNearby] = useState(null)
  const [nearbyLoading, setNearbyLoading] = useState(true)
  const [nearbyError, setNearbyError] = useState('')
  const [nearbyRetry, setNearbyRetry] = useState(0)
  const [itineraryDays, setItineraryDays] = useState(1)
  const [itinerarySelections, setItinerarySelections] = useState({})
  const [planDate, setPlanDate] = useState(() => localDateISO())
  const [notice, setNotice] = useState('')
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('monsoon.saved-cities') || '[]')
      return Array.isArray(saved) ? saved.filter((item) => item?.name && Number.isFinite(item.latitude) && Number.isFinite(item.longitude)).slice(0, 8) : []
    } catch { return [] }
  })

  const loadWeather = async (selected = place, forceDemo = demo) => {
    setLoading(true); setError(''); setPlace(selected)
    try {
      const data = forceDemo ? buildDemoWeather(selected) : await getWeather(selected)
      setWeather(data)
    } catch (err) {
      setError(err.message || 'Weather data could not be loaded.')
      setWeather(null)
    } finally { setLoading(false) }
  }

  useEffect(() => { loadWeather(place, demo) }, [demo])

  useEffect(() => {
    try { localStorage.setItem('monsoon.saved-cities', JSON.stringify(favorites)) } catch { /* Storage may be disabled; this session still works. */ }
  }, [favorites])

  useEffect(() => {
    setSearchError('')
    if (query.trim().length < 2) { setSuggestions([]); return }
    let active = true
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const results = await searchPlaces(query)
        if (active) setSuggestions(results)
      } catch { if (active) { setSuggestions([]); setSearchError('Place search is unavailable. Check your connection and try again.') } }
      finally { if (active) setSearching(false) }
    }, 300)
    return () => { active = false; clearTimeout(timer) }
  }, [query])

  useEffect(() => {
    let active = true
    setCompareLoading(true)
    Promise.all(comparison.map((item) => demo ? Promise.resolve(buildDemoWeather(item)) : getWeather(item)))
      .then((items) => { if (active) setCompareData(items) })
      .catch(() => { if (active) setCompareData([]) })
      .finally(() => { if (active) setCompareLoading(false) })
    return () => { active = false }
  }, [comparison, demo])

  useEffect(() => {
    let active = true
    setNearby(null)
    setNearbyError('')
    setNearbyLoading(true)
    getNearbyPlaces(place)
      .then((data) => { if (active) setNearby(data) })
      .catch((err) => { if (active) setNearbyError(err.message || 'Nearby places could not be loaded.') })
      .finally(() => { if (active) setNearbyLoading(false) })
    return () => { active = false }
  }, [place, nearbyRetry])

  const showPlace = (selected) => {
    setQuery(''); setSuggestions([]); setNotice('')
    setItinerarySelections({})
    loadWeather(selected)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) { setNotice('Location access is not available in this browser.'); return }
    setNotice('Requesting your location…')
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const selected = { name: 'Your location', admin1: 'India', latitude: coords.latitude, longitude: coords.longitude }
      setNotice('Using your location for this session only.')
      setItinerarySelections({})
      loadWeather(selected)
    }, (err) => setNotice(err.code === 1 ? 'Location permission was declined. Search for a destination instead.' : 'Could not get your location. Please search for a destination.'), { enableHighAccuracy: false, timeout: 10000 })
  }

  const recs = useMemo(() => weather ? recommendations(weather, unit) : null, [weather, unit])
  const outdoorWindow = useMemo(() => weather ? findOutdoorWindow(weather.hourly) : null, [weather])
  const hourlySamples = useMemo(() => weather?.hourly?.time?.map((_, index) => index).filter((index) => index % 3 === 0).slice(0, 8) || [], [weather])
  const temperature = (value) => `${Math.round(unit === 'C' ? value : toF(value))}`
  const selectedPlanDay = weather?.daily?.time?.findIndex((date) => date === planDate) ?? -1
  const forecastAvailable = selectedPlanDay >= 0
  const forecastRangeText = weather ? `${dayName(weather.daily.time[0], { day: 'numeric', month: 'short' })} – ${dayName(weather.daily.time.at(-1), { day: 'numeric', month: 'short' })}` : ''
  const forecastCount = Math.min(weather?.daily?.time?.length || 7, 7)
  const todayISO = localDateISO()
  const destinationGuide = getDestinationGuide(weather?.place || place)
  const nearbyAttractions = nearby?.attractions || []
  const nearbyFoodSpots = nearby?.foodSpots || []
  const localFoodChoices = [
    ...nearbyFoodSpots.map((spot) => ({ id: `spot:${spot.id}`, name: spot.name, note: spot.cuisine || spot.category, reviewsUrl: spot.reviewsUrl })),
    ...destinationGuide.foods.map((food) => ({ id: `dish:${food.name}`, ...food, reviewsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${food.name} ${weather?.place.name || place.name}`)}` })),
  ]
  const getSlotChoices = (slot) => {
    if (slot.type === 'attraction') {
      return nearbyAttractions.length ? nearbyAttractions.map((item) => ({ id: item.id, name: item.name, note: `${item.distanceKm} km away · ${item.category}`, directions: item.directions })) : [{ id: 'neighborhood-walk', name: 'Explore the local neighbourhood', note: 'Choose a nearby walk or landmark when you arrive.' }]
    }
    if (slot.type === 'food') {
      return localFoodChoices.length ? localFoodChoices : [{ id: 'regional-food', name: 'Try a regional speciality', note: 'Ask your host or a local guide for a nearby option.' }]
    }
    return [
      { id: 'hotel-rest', name: 'Rest at your stay', note: 'Leave time to recharge.' },
      { id: 'nearby-cafe', name: 'Visit a nearby café', note: 'Use the food list above to pick a café.' },
      { id: 'free-time', name: 'Free time in the neighbourhood', note: 'Keep this block flexible.' },
    ]
  }

  const pickComparison = (index, name) => {
    const found = popularPlaces.find((item) => item.name === name)
    if (!found) return
    setComparison((old) => old.map((item, i) => i === index ? found : item))
  }

  const isCurrentPlaceSaved = weather && favorites.some((item) => favoriteId(item) === favoriteId(weather.place))
  const toggleFavorite = () => {
    if (!weather || weather.place.name === 'Your location') return
    const id = favoriteId(weather.place)
    setFavorites((old) => old.some((item) => favoriteId(item) === id)
      ? old.filter((item) => favoriteId(item) !== id)
      : [...old, weather.place].slice(-8))
  }

  const removeFavorite = (event, item) => {
    event.stopPropagation()
    setFavorites((old) => old.filter((saved) => favoriteId(saved) !== favoriteId(item)))
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#top" aria-label="Monsoon home"><span className="brand-mark"><CloudSun size={21} /></span><span>monsoon<span className="brand-dot">.</span></span></a>
      <nav className="main-nav" aria-label="Main navigation"><a className="active" href="#dashboard">Weather</a><a href="#hourly">Best time</a><a href="#forecast">Forecast</a><a href="#stays">Stay & eat</a><a href="#explore">Explore & plan</a></nav>
      <div className="top-actions"><button className="unit-switch" onClick={() => setUnit(unit === 'C' ? 'F' : 'C')} aria-label={`Switch to ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`}>°{unit}<ChevronDown size={14} /></button><div className="avatar">IN</div></div>
    </header>

    <main id="top">
      <section className="hero-wrap" id="dashboard">
        <div className="hero-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> WEATHER, WITH A LITTLE WANDERLUST</div><h1>Find your forecast.<br /><span>Plan your next escape.</span></h1><p className="hero-subtitle">Thoughtful weather insights for wherever India takes you.</p></div><div className="hero-stamp"><span>✳</span><small>MADE FOR<br />THE JOURNEY</small></div></div>

        <div className="search-row">
          <div className="search-control"><Search size={19} /><input aria-label="Search Indian city or destination" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && suggestions[0]) showPlace(suggestions[0]) }} placeholder="Search a city or destination in India..." autoComplete="off" />{query && <button className="clear-search" onClick={() => setQuery('')} aria-label="Clear search"><X size={16} /></button>}
            {query.trim().length >= 2 && <div className="suggestion-list" role="listbox" aria-label="Search suggestions">{searching ? <div className="suggestion-empty">Looking for places…</div> : searchError ? <div className="suggestion-empty">{searchError}</div> : suggestions.length ? suggestions.map((item) => <button key={`${item.name}-${item.latitude}`} role="option" onClick={() => showPlace(item)}><MapPin size={16} /><span>{item.name}<small>{item.admin1}, India</small></span><ArrowRight size={15} /></button>) : <div className="suggestion-empty">No Indian destinations found. Try a nearby city name.</div>}</div>}
          </div>
          <button className="location-button" onClick={useMyLocation}><Navigation size={16} /> Use my location</button>
        </div>
        {favorites.length > 0 && <div className="favorites-row" aria-label="Saved cities"><span className="favorites-title">SAVED CITIES</span>{favorites.map((item) => <div className="favorite-chip" key={favoriteId(item)}><button className="favorite-open" onClick={() => showPlace(item)}><MapPin size={13} />{item.name}</button><button className="favorite-remove" onClick={(event) => removeFavorite(event, item)} aria-label={`Remove ${item.name} from saved cities`}><X size={13} /></button></div>)}</div>}
        {notice && <div className="notice" role="status">{notice}</div>}

        <div className="weather-layout">
          <section className="current-card">
            {loading ? <div className="state-panel"><span className="loader" /><p>Gathering the latest forecast…</p></div> : error ? <div className="state-panel error-panel"><span className="state-icon">!</span><h2>Weather couldn’t load</h2><p>{error}</p><div className="inline-actions"><button className="button-dark" onClick={() => loadWeather(place, demo)}>Try again</button><button className="button-light" onClick={() => setDemo(true)}>Open demo mode</button></div></div> : weather && <>
              <div className="current-top"><div><div className="location-label"><MapPin size={15} /> CURRENT CONDITIONS</div><div className="city-name-row"><h2>{weather.place.name}</h2>{weather.place.name !== 'Your location' && <button className={`save-city ${isCurrentPlaceSaved ? 'saved' : ''}`} onClick={toggleFavorite} aria-pressed={Boolean(isCurrentPlaceSaved)} aria-label={isCurrentPlaceSaved ? `Remove ${weather.place.name} from saved cities` : `Save ${weather.place.name}`}><Star size={14} fill={isCurrentPlaceSaved ? 'currentColor' : 'none'} />{isCurrentPlaceSaved ? 'Saved' : 'Save city'}</button>}</div><p className="state-name">{weather.place.admin1}, India <span className="tiny-dot" /> {formatDate(new Date())}</p></div><div className="sun-mark">{weatherEmoji(weather.current.weather_code, weather.current.is_day === 1)}</div></div>
              <div className="current-main"><div className="temperature">{temperature(weather.current.temperature_2m)}<sup>°{unit}</sup></div><div className="condition-copy"><strong>{conditionLabel(weather.current)}</strong><span>Feels like {temperature(weather.current.apparent_temperature)}°{unit}</span></div><div className="live-pill"><i /> {weather.mode === 'demo' ? 'DEMO DATA' : 'LIVE'}</div></div>
              <div className="metric-grid"><Metric icon={<Droplets size={18} />} label="Humidity" value={`${weather.current.relative_humidity_2m}%`} /><Metric icon={<Wind size={18} />} label="Wind speed" value={`${Math.round(weather.current.wind_speed_10m)} km/h`} /><Metric icon={<Compass size={18} />} label="Visibility" value={weather.current.visibility == null ? 'Unavailable' : `${(weather.current.visibility / 1000).toFixed(1)} km`} /><Metric icon={<Sun size={18} />} label="Feels like" value={`${temperature(weather.current.apparent_temperature)}°${unit}`} /></div>
              <div className="updated-line"><RefreshCw size={13} /> Updated {formatTime(weather.updatedAt)} <span>·</span> Source: {weather.source}</div>
            </>}
          </section>

          <aside className="recommend-card" id="recommendations">
            <div className="card-title-row"><div><span className="section-kicker">YOUR DAY, CONSIDERED</span><h3>Travel outlook</h3></div><span className="sparkle">✳</span></div>
            {loading ? <div className="rec-skeleton">Preparing your travel notes…</div> : recs ? <><div className={`outlook-badge ${recs.suitability === 'Looks pleasant' ? 'good' : recs.suitability === 'Plan with care' ? 'care' : 'mixed'}`}><span className="outlook-dot" />{recs.suitability}</div><p className="outlook-text">{recs.suitabilityText}</p><div className="rule-list">{recs.rules.slice(0, 2).map((rule) => <div className="rule-item" key={rule.title}><span className="rule-icon">{rule.icon}</span><div><strong>{rule.title}</strong><p>{rule.text}</p></div></div>)}</div><div className="activity-note"><strong>A good idea</strong><p>{recs.activity}</p></div><p className="guidance-note"><ShieldCheck size={13} /> General guidance, not a guarantee. Check local conditions before travel.</p></> : <p className="muted">Recommendations appear when weather loads.</p>}
          </aside>
        </div>
      </section>

      <section className="content-section hourly-section" id="hourly">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> PLAN YOUR HOURS</div><h2>Find a good time to wander<span>.</span></h2><p>Next 24 hours · Three-hour snapshots and a suggestion based on all hourly values.</p></div><div className="forecast-range"><Sun size={16} /> Hourly estimate</div></div>
        <div className="hourly-feature-grid">
          <article className="window-card"><div className="window-eyebrow"><span className="window-icon">✳</span><span>OUTDOOR WINDOW</span></div>{loading ? <p className="window-message">Looking for a comfortable stretch…</p> : outdoorWindow ? <><strong className="window-time">{hourLabel(outdoorWindow.start)} – {hourLabel(outdoorWindow.end)}</strong><p className="window-message">A suggested three-hour period with about {outdoorWindow.temperature}°{unit}, {outdoorWindow.rain}% rain chance, and {outdoorWindow.wind} km/h wind.</p></> : weather ? <p className="window-message">No three-hour period meets the app’s simple outdoor comfort rules in this forecast. Consider a flexible or indoor plan.</p> : <p className="window-message">The hourly suggestion appears when weather is available.</p>}<div className="window-rule-note">Rule: 3 consecutive hours at 18–32°C, rain chance at or below 30%, wind at or below 30 km/h, and no rain, fog, or storm code. Among matches, prefer lower rain, lower wind, and temperatures nearer 25°C. Guidance only.</div></article>
          <div className="hourly-scroll" aria-label="Hourly weather forecast for the next 24 hours">{loading ? <div className="hourly-empty">Loading the hourly forecast…</div> : hourlySamples.length ? hourlySamples.map((index) => <article className="hour-card" key={weather.hourly.time[index]}><span className="hour-time">{hourLabel(weather.hourly.time[index])}</span><span className="hour-icon">{weatherEmoji(weather.hourly.weather_code[index])}</span><strong className="hour-temp">{temperature(weather.hourly.temperature_2m[index])}°{unit}</strong><span className="hour-condition">{conditionLabel(weather.hourly, index)}</span><span className="hour-rain"><Droplets size={12} /> {weather.hourly.precipitation_probability?.[index] ?? '—'}%</span></article>) : <div className="hourly-empty">{error || 'Hourly details are not available for this location.'}</div>}</div>
        </div>
        <div className="source-note">Hourly values and suggested timing are estimates from {weather?.source || 'Open-Meteo'}.</div>
      </section>

      <section className="content-section forecast-section" id="forecast">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> THE DAYS AHEAD</div><h2>A week, at a glance<span>.</span></h2><p>Forecast estimate · {forecastRangeText || 'Next 7 days'} · Daily outlook for {weather?.place.name || place.name}.</p></div><div className="forecast-range"><CalendarDays size={16} /> Up to {forecastCount} days <ArrowDown size={14} /></div></div>
        {weather ? <div className="forecast-strip">{weather.daily.time.slice(0, 7).map((date, index) => <article className={`forecast-day ${index === 0 ? 'today' : ''}`} key={date}><div className="day-label">{index === 0 ? 'TODAY' : dayName(date).toUpperCase()}</div><div className="day-weather">{weatherEmoji(weather.daily.weather_code[index])}</div><div className="day-condition">{conditionLabel(weather.daily, index)}</div><div className="day-temps"><strong>{temperature(weather.daily.temperature_2m_max[index])}°{unit}</strong><span>{temperature(weather.daily.temperature_2m_min[index])}°{unit}</span></div><div className="rain-prob"><Droplets size={13} /> {weather.daily.precipitation_probability_max?.[index] ?? '—'}%</div></article>)}</div> : <div className="forecast-placeholder">{loading ? 'Loading forecast…' : 'Forecast is not available. Try again or open demo mode.'}</div>}
        <div className="source-note">Forecast estimates from {weather?.source || 'Open-Meteo'} · Daily precipitation probability is shown when supplied.</div>
      </section>

      <section className="content-section destination-guide" id="stays">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> LOCAL STAYS & FLAVOURS</div><h2>Stay and eat in <span>{weather?.place.name || place.name}</span>.</h2><p>Luxury hotel ideas and local dishes to look for on your trip.</p></div><div className="compare-label"><BedDouble size={17} /> DESTINATION GUIDE</div></div>
        <div className="guide-layout">
          <section className="guide-panel" aria-labelledby="guide-stays-title">
            <div className="guide-panel-heading"><span className="guide-icon"><BedDouble size={17} /></span><div><h3 id="guide-stays-title">Five-star stays</h3><p>{destinationGuide.isCurated ? 'Selected hotel websites for this destination.' : 'Find current five-star options near this destination.'}</p></div></div>
            {destinationGuide.hotels.length ? <div className="hotel-list">{destinationGuide.hotels.map((hotel) => <a className="hotel-link" href={hotel.url} target="_blank" rel="noreferrer" key={hotel.name}><span><strong>{hotel.name}</strong><small>{hotel.area}</small></span><ExternalLink size={15} /></a>)}</div> : <a className="hotel-search-link" href={hotelSearchUrl(weather?.place || place)} target="_blank" rel="noreferrer"><span>Search five-star hotels near {weather?.place.name || place.name}</span><ExternalLink size={15} /></a>}
          </section>
          <section className="guide-panel" aria-labelledby="guide-food-title">
            <div className="guide-panel-heading"><span className="guide-icon food"><Utensils size={17} /></span><div><h3 id="guide-food-title">Local food to try</h3><p>{destinationGuide.foods.length ? `Regional favourites from ${weather?.place.admin1 || place.admin1}.` : 'We are adding food guides for more regions.'}</p></div></div>
            {destinationGuide.foods.length ? <ul className="food-list">{destinationGuide.foods.map((food) => <li key={food.name}><strong>{food.name}</strong><span>{food.note}</span></li>)}</ul> : <p className="guide-empty">Try a local market or ask your host for a regional speciality.</p>}
          </section>
        </div>
        <p className="guide-note">Hotel links open the property’s official website or a hotel search. Availability and rates can change; check details before booking.</p>
      </section>

      <section className="content-section explore-section" id="explore">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> MAKE THE MOST OF YOUR VISIT</div><h2>Explore <span>{weather?.place.name || place.name}</span>.</h2><p>Nearby sights, food spots, real visitor feedback links, and route options.</p></div><div className="compare-label"><MapPin size={16} /> NEARBY GUIDE</div></div>
        {nearbyLoading ? <div className="explore-state">Finding places around {place.name}…</div> : nearbyError ? <div className="explore-state"><span>{nearbyError}</span><button className="button-light" onClick={() => setNearbyRetry((attempt) => attempt + 1)}>Try nearby search again</button></div> : <>
          <div className="explore-grid">
            <section className="explore-panel" aria-labelledby="nearby-attractions-title">
              <div className="explore-panel-heading"><span className="guide-icon"><Compass size={17} /></span><div><h3 id="nearby-attractions-title">Popular nearby places</h3><p>Famous destination highlights and map-listed sights, sorted by straight-line distance from {weather?.place.name || place.name}.</p></div></div>
              {nearbyAttractions.length ? <div className="nearby-list">{nearbyAttractions.map((spot) => <article className="nearby-card" key={spot.id}><div className="nearby-card-main"><a href={spot.mapUrl} target="_blank" rel="noreferrer"><strong>{spot.name}</strong><ExternalLink size={13} /></a><small>{spot.category} · {spot.distanceKm} km away{spot.featured ? ' · Featured' : ''}</small></div><div className="route-links"><a href={spot.directions.transit} target="_blank" rel="noreferrer">Bus/train/metro</a><a href={spot.directions.driving} target="_blank" rel="noreferrer">Cab/auto</a><a href={spot.directions.walking} target="_blank" rel="noreferrer">Walk</a></div></article>)}</div> : <p className="explore-empty">No mapped sights were found nearby. Try searching the area on <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`attractions near ${weather?.place.name || place.name}`)}`} target="_blank" rel="noreferrer">Google Maps</a>.</p>}
            </section>
            <section className="explore-panel" aria-labelledby="nearby-food-title">
              <div className="explore-panel-heading"><span className="guide-icon food"><Utensils size={17} /></span><div><h3 id="nearby-food-title">Local food & visitor feedback</h3><p>Nearby food places plus regional dishes to look for.</p></div></div>
              {nearbyFoodSpots.length ? <div className="nearby-list">{nearbyFoodSpots.slice(0, 7).map((spot) => <article className="nearby-card" key={spot.id}><div className="nearby-card-main"><a href={spot.mapUrl} target="_blank" rel="noreferrer"><strong>{spot.name}</strong><ExternalLink size={13} /></a><small>{spot.cuisine || spot.category} · {spot.distanceKm} km away</small></div><a className="review-link" href={spot.reviewsUrl} target="_blank" rel="noreferrer">Reviews & photos</a></article>)}</div> : <p className="explore-empty">No mapped food spots found nearby. Browse <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`restaurants near ${weather?.place.name || place.name}`)}`} target="_blank" rel="noreferrer">restaurants on Google Maps</a>.</p>}
              {destinationGuide.foods.length > 0 && <div className="local-specialties"><strong>Local specialities</strong><div>{destinationGuide.foods.map((food) => <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${food.name} ${weather?.place.name || place.name}`)}`} target="_blank" rel="noreferrer" key={food.name}>{food.name}<ExternalLink size={12} /></a>)}</div></div>}
            </section>
          </div>
          <p className="map-attribution">{nearby.notice && <>{nearby.notice} </>}Nearby place data: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a> plus curated destination highlights. Google Maps links open current visitor feedback and route options; reviews are not reproduced in this app.</p>
        </>}
      </section>

      <section className="content-section itinerary-section" id="itinerary">
        <div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> YOUR DAYS, YOUR PACE</div><h2>Plan a week in <span>{weather?.place.name || place.name}</span>.</h2><p>Choose 1–7 days, then customize each stop. Each day runs from 9:00 AM to 10:00 PM.</p></div><label className="itinerary-days"><span>Trip length</span><select aria-label="Number of itinerary days" value={itineraryDays} onChange={(event) => setItineraryDays(Number(event.target.value))}>{Array.from({ length: 7 }, (_, index) => <option value={index + 1} key={index + 1}>{index + 1} {index === 0 ? 'day' : 'days'}</option>)}</select><ChevronDown size={14} /></label></div>
        <div className="itinerary-days-grid">{Array.from({ length: itineraryDays }, (_, dayIndex) => <article className="itinerary-day" key={dayIndex}><div className="itinerary-day-heading"><strong>Day {dayIndex + 1}</strong><span>9:00 AM – 10:00 PM</span></div><div className="schedule-grid">{itinerarySlots.map((slot, slotIndex) => {
          const choices = getSlotChoices(slot)
          const selectionKey = `${place.latitude},${place.longitude}:${dayIndex}:${slotIndex}`
          const chosen = choices.find((choice) => choice.id === itinerarySelections[selectionKey]) || choices[(dayIndex + slotIndex) % choices.length]
          return <div className="schedule-slot" key={selectionKey}><label className="schedule-time" htmlFor={`plan-${dayIndex}-${slotIndex}`}>{slot.start} – {slot.end}<small>{slot.title}</small></label><select id={`plan-${dayIndex}-${slotIndex}`} value={chosen.id} onChange={(event) => setItinerarySelections((old) => ({ ...old, [selectionKey]: event.target.value }))}>{choices.map((choice) => <option key={choice.id} value={choice.id}>{choice.name}</option>)}</select><p>{chosen.note}</p>{chosen.directions && <div className="route-links"><a href={chosen.directions.transit} target="_blank" rel="noreferrer">Transit</a><a href={chosen.directions.driving} target="_blank" rel="noreferrer">Cab/auto</a><a href={chosen.directions.walking} target="_blank" rel="noreferrer">Walk</a></div>}{chosen.reviewsUrl && <a className="review-link" href={chosen.reviewsUrl} target="_blank" rel="noreferrer">Visitor reviews</a>}</div>
        })}</div></article>)}</div>
        <p className="itinerary-note">This is a flexible planning template, not a booked tour. Check opening times, local travel schedules, weather and guardian-approved travel plans before heading out.</p>
      </section>

      <section className="content-section compare-section" id="compare">
        <div className="section-heading compare-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> PICK YOUR PLACE</div><h2>Two destinations. <span>One better plan.</span></h2><p>Compare today’s conditions to decide where the day might take you.</p></div><div className="compare-label"><span className="compare-mini-icon">⇄</span> SIDE BY SIDE</div></div>
        <div className="compare-selectors">{comparison.map((item, index) => <label key={index} className="select-wrap"><span className="sr-only">Destination {index + 1}</span><MapPin size={16} /><select value={item.name} onChange={(e) => pickComparison(index, e.target.value)}>{popularPlaces.map((city) => <option key={city.name} value={city.name}>{city.name}, {city.admin1}</option>)}</select><ChevronDown size={15} /></label>)}</div>
        <div className="comparison-grid">{compareLoading ? <div className="compare-loading">Comparing conditions…</div> : compareData.length === 2 ? compareData.map((item, index) => { const rec = recommendations(item, unit); const temp = item.current.temperature_2m; return <article className={`compare-card compare-${index}`} key={item.place.name}><div className="compare-city-top"><div><span className="compare-overline">{index === 0 ? 'DESTINATION A' : 'DESTINATION B'}</span><h3>{item.place.name}</h3><p>{item.place.admin1}, India</p></div><span className="compare-weather-icon">{weatherEmoji(item.current.weather_code)}</span></div><div className="compare-condition"><strong>{temperature(temp)}°{unit}</strong><span>{conditionLabel(item.current)}</span></div><div className="compare-stats"><span><Droplets size={15} /> Rain <b>{item.daily.precipitation_probability_max?.[0] ?? '—'}%</b></span><span><Wind size={15} /> Wind <b>{Math.round(item.current.wind_speed_10m)} km/h</b></span></div><div className="compare-verdict"><span className="outlook-dot" />{rec.suitability}<small>{rec.suitabilityText}</small></div></article> }) : <div className="compare-loading">Comparison data is unavailable. Check your connection or switch to demo mode.</div>}</div>
        {compareData.length === 2 && <p className="compare-summary"><Check size={15} /> {compareData[0].current.temperature_2m > compareData[1].current.temperature_2m ? compareData[0].place.name : compareData[1].place.name} is cooler right now. Compare rain and wind above to choose what suits your plans.</p>}
      </section>

      <section className="planner-section" id="planner"><div className="planner-copy"><div className="eyebrow"><span className="eyebrow-line" /> MAKE A LITTLE PLAN</div><h2>Your trip, <span>weather-ready.</span></h2><p>Choose your destination and date. We’ll use the provider’s forecast when it covers your plans.</p><div className="planner-inputs"><label className="select-wrap"><MapPin size={16} /><select value={place.name} onChange={(e) => { const selected = popularPlaces.find((item) => item.name === e.target.value); if (selected) showPlace(selected) }}>{popularPlaces.map((city) => <option value={city.name} key={city.name}>{city.name}, {city.admin1}</option>)}</select><ChevronDown size={15} /></label><label className="date-wrap"><CalendarDays size={16} /><input aria-label="Planned travel date" type="date" value={planDate} min={todayISO} onChange={(e) => setPlanDate(e.target.value)} /></label></div></div>
        <div className="planner-result">{weather && forecastAvailable ? <><div className="planner-result-head"><span className="planner-day">{planDate === weather.daily.time[0] ? 'TODAY' : dayName(planDate, { weekday: 'long', day: 'numeric', month: 'short' }).toUpperCase()}</span><span className="planner-temp">{temperature(weather.daily.temperature_2m_max[selectedPlanDay])}°{unit} <small>/ {temperature(weather.daily.temperature_2m_min[selectedPlanDay])}°{unit}</small></span></div><div className="planner-condition">{weatherEmoji(weather.daily.weather_code[selectedPlanDay])}<span>{conditionLabel(weather.daily, selectedPlanDay)}<small>{weather.daily.precipitation_probability_max?.[selectedPlanDay] ?? '—'}% chance of rain</small></span></div><div className="packing-list"><strong>PACKING NOTES</strong><div><span><Check size={14} /> {weather.daily.precipitation_probability_max?.[selectedPlanDay] >= 40 ? 'Umbrella or light raincoat' : 'Water bottle'}</span><span><Check size={14} /> {weather.daily.temperature_2m_max[selectedPlanDay] >= 32 ? 'Sun protection' : 'Comfortable walking shoes'}</span></div></div></> : <div className="outside-range"><CalendarDays size={22} /><strong>{weather ? 'That date is outside the available forecast' : loading ? 'Loading your planner…' : 'Planner forecast unavailable'}</strong><p>{weather ? `This ${weather.mode === 'demo' ? 'sample data set' : 'Open-Meteo forecast'} covers ${weather.daily.time[0]} to ${weather.daily.time.at(-1)}. A reliable date-specific forecast isn’t available for ${planDate}; the app won’t guess.` : 'Try again or use demo mode to explore this feature.'}</p></div>}</div>
      </section>

      <section className="logic-note"><div className="logic-icon">✳</div><div><strong>How the “smart” suggestions work</strong><p>Clear, rule-based guidance from current weather data. For example, rain can prompt an umbrella suggestion; high temperatures suggest water and shade; fog suggests extra travel time. This demo uses explainable rules, not a trained AI model.</p></div><a href="#recommendations">See today’s notes <ArrowRight size={14} /></a></section>
    </main>

    <footer className="footer"><a className="brand footer-brand" href="#top"><span className="brand-mark"><CloudSun size={19} /></span><span>monsoon<span className="brand-dot">.</span></span></a><p>Made for curious travellers across India.</p><div className="footer-right"><button className={`data-mode ${demo ? 'demo-mode' : ''}`} onClick={() => { setDemo(!demo); setNotice(!demo ? 'Demo mode is on: all displayed weather uses sample data.' : 'Live mode is on: fetching from Open-Meteo.') }}><span />{demo ? 'DEMO MODE · sample data' : 'LIVE DATA · Open-Meteo'}</button><a href="https://open-meteo.com" target="_blank" rel="noreferrer">Weather data by Open-Meteo (normalized)</a></div></footer>
  </div>
}

function Metric({ icon, label, value }) { return <div className="metric"><span className="metric-icon">{icon}</span><span className="metric-copy"><small>{label}</small><strong>{value}</strong></span></div> }

export default App
