import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { resolve } from 'node:path'

const children = new Set()
let stopping = false

function findFreePort() {
  return new Promise((resolvePort, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close((error) => error ? reject(error) : resolvePort(port))
    })
  })
}

function start(args, label, env = process.env) {
  const child = spawn(process.execPath, args, { stdio: 'inherit', env })
  children.add(child)
  child.once('error', (error) => {
    console.error(`${label} could not start: ${error.message}`)
    shutdown(1)
  })
  child.once('exit', (code) => {
    children.delete(child)
    if (!stopping) shutdown(code || 0)
  })
  return child
}

function shutdown(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill()
  process.exitCode = code
}

process.once('SIGINT', () => shutdown())
process.once('SIGTERM', () => shutdown())

try {
  const apiPort = await findFreePort()
  start(['server/index.js'], 'Weather API', { ...process.env, PORT: String(apiPort) })
  start([resolve('node_modules/vite/bin/vite.js'), '--host', '0.0.0.0'], 'Vite', { ...process.env, API_PORT: String(apiPort) })
  console.log(`Vite will proxy API requests to the new backend on port ${apiPort}.`)
} catch (error) {
  console.error(`Could not select a backend port: ${error.message}`)
  shutdown(1)
}
