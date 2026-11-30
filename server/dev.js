import { spawn } from 'node:child_process'
import { resolve } from 'node:path'

const children = new Set()
let stopping = false

function start(args, label) {
  const child = spawn(process.execPath, args, { stdio: 'inherit' })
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

start(['server/index.js'], 'Weather API')
setTimeout(() => {
  if (!stopping) start([resolve('node_modules/vite/bin/vite.js'), '--host', '0.0.0.0'], 'Vite')
}, 500)
