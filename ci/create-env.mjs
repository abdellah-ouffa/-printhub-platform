import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'

const [target = 'ci/.env.ci'] = process.argv.slice(2)
const port = (name, fallback) => process.env[name] ?? fallback
const secret = () => randomBytes(24).toString('hex')
const appPort = port('APP_PORT', '3100')

const values = {
  PAYLOAD_SECRET: `${secret()}${secret()}`,
  DATABASE_OWNER_PASSWORD: secret(),
  DATABASE_APP_PASSWORD: secret(),
  SERVER_URL: `http://localhost:${appPort}`,
  SHOW_DEMO_CONTENT: 'true',
  SECURE_COOKIES: 'false',
  GOOGLE_CLIENT_ID: '',
  GOOGLE_CLIENT_SECRET: '',
  TRUSTED_PROXIES: '',
  APP_IMAGE: port('APP_IMAGE', 'printhub-ci-app'),
  TOOLS_IMAGE: port('TOOLS_IMAGE', 'printhub-ci-tools'),
  APP_PORT: appPort,
  APP_SECOND_PORT: port('APP_SECOND_PORT', '3101'),
  PROXY_PORT: port('PROXY_PORT', '3180'),
  DEMO_ADMIN_EMAIL: 'admin@ci.printhub.test',
  DEMO_EDITOR_EMAIL: 'editor@ci.printhub.test',
  DEMO_SALES_EMAIL: 'sales@ci.printhub.test',
  DEMO_STAFF_PASSWORD: `Ci-${secret()}`,
}

const lines = Object.entries(values).map(([name, value]) => `${name}=${value}`)
writeFileSync(target, `${lines.join('\n')}\n`, { mode: 0o600 })
console.log(`Disposable test settings written to ${target}.`)
