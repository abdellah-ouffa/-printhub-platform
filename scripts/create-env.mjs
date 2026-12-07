import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const GENERATED = [
  'PAYLOAD_SECRET',
  'DATABASE_OWNER_PASSWORD',
  'DATABASE_APP_PASSWORD',
  'DEMO_STAFF_PASSWORD',
]

if (existsSync('.env')) {
  console.log('.env already exists and was left unchanged.')
} else {
  const lines = readFileSync('.env.example', 'utf8').split('\n')
  const filled = lines.map((line) => {
    const [name] = line.split('=')
    return GENERATED.includes(name) ? `${name}=${randomBytes(24).toString('hex')}` : line
  })
  writeFileSync('.env', filled.join('\n'))
  console.log('.env created with random local secrets.')
}
