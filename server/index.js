import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { ApiError, findIndianPlaces, getLocationWeather } from './openMeteo.js'
import { findNearbyPlaces } from './openStreetMap.js'

const port = Number(process.env.PORT) || 3001
const staticRoot = resolve('dist')
const contentTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
}

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

async function sendAppFile(pathname, response) {
  let decodedPath
  try { decodedPath = decodeURIComponent(pathname) } catch { return false }
  let filePath = resolve(staticRoot, decodedPath === '/' ? 'index.html' : `.${decodedPath}`)
  if (filePath !== staticRoot && !filePath.startsWith(`${staticRoot}${sep}`)) return false

  try {
    let body
    try {
      body = await readFile(filePath)
    } catch (error) {
      if (error.code !== 'ENOENT' || extname(filePath)) return false
      filePath = resolve(staticRoot, 'index.html')
      body = await readFile(filePath)
    }
    response.writeHead(200, {
      'Content-Type': contentTypes[extname(filePath)] || 'application/octet-stream',
      'Cache-Control': filePath.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    })
    response.end(body)
    return true
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return false
  }
}

async function handle(request, response) {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`)
  if (request.method !== 'GET') {
    sendJson(response, 405, { error: 'Only GET requests are supported.' })
    return
  }

  try {
    if (url.pathname === '/api/health') {
      sendJson(response, 200, { status: 'ok', provider: 'Open-Meteo', apiKeyRequired: false })
      return
    }
    if (url.pathname === '/api/places') {
      const results = await findIndianPlaces(url.searchParams.get('q') || '')
      sendJson(response, 200, { results })
      return
    }
    if (url.pathname === '/api/weather') {
      const latValue = url.searchParams.get('lat')
      const lonValue = url.searchParams.get('lon')
      const latitude = latValue?.trim() ? Number(latValue) : Number.NaN
      const longitude = lonValue?.trim() ? Number(lonValue) : Number.NaN
      const weather = await getLocationWeather({
        latitude,
        longitude,
        name: url.searchParams.get('name'),
        admin1: url.searchParams.get('admin1'),
      })
      sendJson(response, 200, weather)
      return
    }
    if (url.pathname === '/api/nearby') {
      const latValue = url.searchParams.get('lat')
      const lonValue = url.searchParams.get('lon')
      const latitude = latValue?.trim() ? Number(latValue) : Number.NaN
      const longitude = lonValue?.trim() ? Number(lonValue) : Number.NaN
      const nearby = await findNearbyPlaces(latitude, longitude, url.searchParams.get('name'), url.searchParams.get('admin1'))
      sendJson(response, 200, nearby)
      return
    }
    if (url.pathname.startsWith('/api/')) {
      sendJson(response, 404, { error: 'API route not found.' })
      return
    }
    if (!await sendAppFile(url.pathname, response)) sendJson(response, 404, { error: 'Page not found.' })
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 500
    sendJson(response, status, { error: error.message || 'The server could not complete the weather request.' })
  }
}

const server = createServer((request, response) => {
  handle(request, response).catch((error) => {
    if (!response.headersSent) sendJson(response, 500, { error: 'Unexpected server error. Please try again.' })
  })
})

server.listen(port, () => {
  console.log(`Weather app listening on port ${port}`)
  console.log('Using Open-Meteo live weather and geocoding APIs; no API key is required.')
})
