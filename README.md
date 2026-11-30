# Monsoon — India Weather & Travel Guide

A responsive student project for checking live weather and planning travel in India. The existing React/Vite frontend calls a small Node.js backend, which requests data from Open-Meteo. **No API key or account is required.** If the network or provider is unavailable, live data is shown as unavailable; sample data is a separate, clearly labeled mode.

The “smart” travel advice uses transparent rules. This project does not use a trained AI or machine learning model.

## Features

- Search and select Indian cities and destinations.
- Current temperature, weather condition, feels-like temperature, humidity, wind, visibility when available, update time, and data source.
- Seven-day forecast estimates with high/low temperatures and precipitation chance when available.
- A next-24-hour outlook with a suggested three-hour outdoor window.
- Saved city shortcuts that stay in this browser for quick access.
- Explainable travel suggestions based on live conditions.
- Two-destination comparison and a date planner limited to forecast dates returned by the provider.
- Destination guides with curated five-star hotel links and local food suggestions for popular cities, plus hotel search for other searched places.
- Famous highlights for the featured destinations, plus nearby map-listed attractions and food spots with distances, visitor-review links, map directions, and a customizable one-to-seven-day itinerary.
- Celsius by default, with a Celsius/Fahrenheit switch.
- Optional, clearly labeled sample data for demonstrations without network access.
- Responsive layout, loading and error messages, and user-initiated browser location.

## Required software

- Node.js 18.18 or newer
- npm
- A modern browser with internet access for live weather

No separate server package is needed: the backend uses Node’s built-in HTTP server and `fetch`.

## Install and run

1. Open this folder in a terminal and install dependencies:

   ```bash
   npm install
   ```

2. Start the app:

   ```bash
   npm run dev
   ```

   This starts both the backend API and the frontend. The launcher selects a free API port and configures Vite to proxy to it, so an older process on port `3001` cannot intercept nearby-place requests. Open the Vite URL printed in the terminal, usually `http://localhost:5173`; if that port is occupied, Vite prints the next available port.

To run only the backend API separately, use `npm run server`.

## Deploy with Docker

The Docker image builds the frontend and runs it with the API from one server. Build and start it with:

```bash
docker build -t monsoon-weather .
docker run --rm -p 3000:3000 monsoon-weather
```

Open `http://localhost:3000`. The container also uses the hosting platform's `PORT` environment variable when provided.

Vite proxies `/api` requests to the backend in development and preview. For a production bundle, run `npm run build`; keep the backend running while using `npm run preview`.

The optional `.env.example` documents `VITE_DEMO_MODE`. Copy it to `.env` only if you want to start the frontend in sample mode by setting `VITE_DEMO_MODE=true`, then restart Vite. You can also switch modes using the footer. Demo values are never presented as live data. `.gitignore` excludes `.env`.

## Backend API

All routes return JSON. The frontend uses same-origin `/api` paths through the Vite proxy. You can also call the backend directly:

| Method and route | Purpose |
| --- | --- |
| `GET /api/health` | Returns server status, provider name, and `apiKeyRequired: false`. |
| `GET /api/places?q=Jaipur` | Searches for up to seven Indian locations. |
| `GET /api/weather?lat=26.9124&lon=75.7873&name=Jaipur&admin1=Rajasthan` | Returns current weather and forecast for those coordinates. |
| `GET /api/nearby?lat=26.9124&lon=75.7873&name=Jaipur&admin1=Rajasthan` | Returns nearby OpenStreetMap sights and food spots plus curated famous highlights (for supported destinations), with distances and map links. |

Example requests:

```text
http://localhost:3001/api/health
http://localhost:3001/api/places?q=Jaipur
http://localhost:3001/api/weather?lat=26.9124&lon=75.7873&name=Jaipur&admin1=Rajasthan
```

The server validates search text and coordinate ranges, checks provider responses for missing data, applies a nine-second timeout, and briefly caches weather responses in memory. It does not expose any credential because none is used.

## Data and recommendations

1. React sends the search text to `/api/places`. The backend calls Open-Meteo Geocoding with `countryCode=IN` and returns only India matches and their coordinates.
2. When the user selects a place, React calls `/api/weather`. The backend requests current and daily weather from Open-Meteo Forecast API, using Celsius, km/h, and the location’s automatic timezone.
3. Current visibility is taken from the nearest available hourly value. If visibility is missing from provider data, the UI reports it as unavailable.
4. The provider’s daily high/low, condition, and precipitation-probability-max fields make up the forecast. Forecasts are estimates and may change. The planner only uses dates in the returned daily range; it does not invent weather outside it.
5. `src/weather.js` applies straightforward rules to the returned conditions. Examples: rain suggests an umbrella; temperatures of 34°C or above suggest water and sun protection; fog suggests allowing extra travel time; wind of 35 km/h or more suggests checking exposed activities.

The hourly section looks for a suitable three-hour period in the next 24 hours where each hour is 18–32°C, rain probability is at most 30%, wind is at most 30 km/h, and no rain, fog, or storm code is reported. Among qualifying periods, it prefers lower average rain chance, lower average wind, and a temperature closer to 25°C. If none qualifies, the app says so. It is a convenience rule, not a safety rating or guarantee. Saved cities stay in this browser’s local storage; “Your location” is never saved as a favorite.

Suggestions explain the conditions that prompted them. They are general travel guidance, not guarantees or emergency advice.

### Official API documentation

- [Open-Meteo Forecast API](https://open-meteo.com/en/docs)
- [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [Open-Meteo pricing and usage terms](https://open-meteo.com/en/pricing)

## Engineering mini-project notes

### Abstract

Monsoon is a responsive application that displays live weather and travel suggestions for destinations in India. React calls a small Node backend, and the backend retrieves current weather and forecasts from Open-Meteo. Explainable rules turn the returned conditions into packing and activity suggestions. Users can compare two destinations and plan within the available forecast range.

### Problem statement

Travellers often check several weather details for different destinations before deciding what to pack or whether to plan outdoor activities. This project presents those details together with simple, weather-aware suggestions.

### Objectives

- Search Indian destinations and display their live weather.
- Show current observations separately from forecast estimates.
- Explain travel suggestions with the weather conditions that triggered them.
- Compare destinations and support short date-based plans.
- Keep the project small, responsive, and honest about sample data and forecast limits.

### Proposed system and main modules

1. **Weather dashboard and search:** React interface, Indian city suggestions, current readings, source, and update time.
2. **Backend API:** Node routes for health, place search, and weather lookup.
3. **Provider client:** Open-Meteo calls and normalized results in `server/openMeteo.js`.
4. **Hourly travel planner:** next-24-hour estimates and a rule-based three-hour outdoor window.
5. **Forecast, comparison, and date planner:** React sections using only returned forecast dates.
6. **Saved cities:** up to eight destinations stored in browser local storage.
7. **Recommendation logic:** deterministic weather rules in `src/weather.js`.
8. **Demo mode:** separate local sample data with an explicit demo label.

### System architecture and data flow

```text
React frontend
  ├─ GET /api/places?q=... ─> Vite proxy ─> Node backend ─> Open-Meteo Geocoding
  └─ GET /api/weather?lat=...&lon=... ─> Vite proxy ─> Node backend
                                                        └─> Open-Meteo Forecast
Normalized weather JSON <──────────────────────────────────┘
  └─> dashboard + hourly outdoor window + forecast + comparison + suggestions
```

### Technologies and tools

React 18, Vite, Node.js built-in HTTP server and `fetch`, CSS, Open-Meteo Forecast and Geocoding APIs.

### Recommendation logic examples

The function `recommendations` uses a short list of weather codes and thresholds. For example, a rain code or current precipitation prompts an umbrella; hot weather prompts water and sun protection; fog prompts extra travel time; strong wind prompts caution around exposed activities. These are explainable rules, not a trained AI model.

### API configuration

No API key is needed. The backend runs with `npm run server`; no `.env` file is required. `.env.example` only documents the optional frontend demo switch.

### Main-feature check steps

1. Start the backend and open `http://localhost:3001/api/health`; confirm the JSON says `status: "ok"` and identifies Open-Meteo.
2. Open `/api/places?q=Jaipur`; confirm the results are India locations with coordinates.
3. Search Jaipur in the app; verify current values, source, update time, and forecast appear.
4. Inspect the hourly outlook and suggested window. If no period meets the rules, confirm the app says so.
5. Save a city, reload, open it from the saved-city chips, then remove it. Use current location and confirm it is not offered as a favorite.
6. Compare two cities and change one selector; check temperature, rain, wind, and suitability.
7. Choose a date in the forecast range, then a date beyond it; verify the planner explains when no forecast is available.
8. Switch to demo mode and confirm its label. Try disconnecting the network in live mode and confirm an error appears instead of sample data.
9. Resize to phone width and try the search, hourly strip, saved cities, and planner.

### Limitations and future improvements

- The Forecast API returns up to 16 forecast days; this app requests seven. Forecasts are estimates, and the provider’s model coverage and update timing vary by location.
- Open-Meteo’s free public API has usage limits and terms. Check its current pricing/usage page before deploying beyond a student demonstration.
- The current free public tier is for non-commercial use and lists limits of 600 requests/minute, 5,000/hour, 10,000/day, and 300,000/month. These limits can change; check the provider page before relying on them. Weather data uses CC BY 4.0 and requires attribution, which appears in the app footer.
- Visibility may be unavailable at some locations. The backend uses the nearest hourly value when supplied.
- Recommendations use fixed thresholds and do not include traffic, road closures, personal needs, or official alerts.
- Possible improvements include an optional map, language choices, activity preferences, and more robust per-user request limits.

### Short presentation script

“This is Monsoon, a weather-aware travel guide for Indian cities. The React app sends city searches and coordinates to a small Node backend, which retrieves live data from Open-Meteo. No API key is needed. The dashboard shows current conditions and the forecast section shows the provider’s seven-day estimate. The hourly planner finds a three-hour stretch that meets simple comfort rules, and saved-city shortcuts make repeat searches quicker. Travel advice uses clear rules, not a trained AI model. I can compare cities, plan within the forecast range, and switch to labeled sample data for an offline demonstration.”

## Project structure

```text
server/
  index.js          HTTP routes and input validation
  openMeteo.js      Provider calls, normalization, and short cache
src/
  App.jsx           Dashboard, forecast, comparison, planner
  main.jsx          React entry point
  styles.css        Responsive styling
  weather.js        Frontend API client, demo data, recommendation rules
.env.example        Optional demo-mode setting
vite.config.js      Development/preview proxy to backend
```
