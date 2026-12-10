import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'

const WORKING_PROJECT = 'printhub'
const WORKING_ENV_FILE = path.resolve(import.meta.dirname, '../../.env')
const PROJECT_NAME = /^[a-z0-9][a-z0-9_-]*$/
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])
const APP_SERVICES = ['app', 'app-second']

let verifiedProject = null

function refuse(reason) {
  throw new Error(`Refusing to run against this configuration: ${reason}`)
}

function samePath(first, second) {
  if (!existsSync(first) || !existsSync(second)) return false
  const normalize = (file) => realpathSync(file).toLowerCase()
  return normalize(first) === normalize(second)
}

export function readSettings(file) {
  return Object.fromEntries(
    readFileSync(file, 'utf8')
      .split('\n')
      .filter((line) => line.includes('='))
      .map((line) => line.trim().split(/=(.*)/s).slice(0, 2)),
  )
}

function docker(...args) {
  return execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function inspect(container) {
  try {
    return JSON.parse(docker('inspect', container))[0]
  } catch {
    return refuse(`container ${container} is not available`)
  }
}

function environmentOf(container) {
  return Object.fromEntries((container.Config.Env ?? []).map((entry) => entry.split(/=(.*)/s)))
}

function labelsOf(container) {
  return container.Config.Labels ?? {}
}

function containerPublishing(url) {
  const target = new URL(url)
  if (!LOCAL_HOSTS.has(target.hostname)) refuse(`${url} is not a local test address`)
  const names = docker('ps', '--filter', `publish=${target.port}`, '--format', '{{.Names}}')
    .split('\n')
    .map((name) => name.trim())
    .filter(Boolean)
  if (names.length !== 1) refuse(`${url} is not served by exactly one container`)
  return inspect(names[0])
}

function checkTarget(url, project, services, settings) {
  const container = containerPublishing(url)
  const labels = labelsOf(container)
  if (labels['com.docker.compose.project'] !== project) {
    refuse(`${url} belongs to another Compose project`)
  }
  if (!services.includes(labels['com.docker.compose.service'])) {
    refuse(`${url} is not served by one of: ${services.join(', ')}`)
  }
  if (!APP_SERVICES.includes(labels['com.docker.compose.service'])) return container
  const environment = environmentOf(container)
  const databaseUrl = new URL(environment.DATABASE_URL ?? 'postgres://invalid')
  if (environment.SERVER_URL !== settings.SERVER_URL) refuse(`${url} uses other settings`)
  if (environment.PAYLOAD_SECRET !== settings.PAYLOAD_SECRET) refuse(`${url} uses another secret`)
  if (databaseUrl.hostname !== 'database') refuse(`${url} uses an outside database`)
  if (decodeURIComponent(databaseUrl.password) !== settings.DATABASE_APP_PASSWORD) {
    refuse(`${url} uses another database account`)
  }
  return container
}

function networksWithDatabase(database) {
  return Object.entries(database.NetworkSettings.Networks ?? {})
    .filter(([, network]) => (network.Aliases ?? []).includes('database'))
    .map(([name]) => name)
}

function checkDatabase(project, settings, app) {
  const database = inspect(`${project}-database-1`)
  const labels = labelsOf(database)
  if (labels['com.docker.compose.project'] !== project) refuse('the database is not in the stack')
  if (labels['com.docker.compose.service'] !== 'database') refuse('the database is not the stack')
  const environment = environmentOf(database)
  if (environment.POSTGRES_PASSWORD !== settings.DATABASE_OWNER_PASSWORD) {
    refuse('the database uses other settings')
  }
  if (environment.APP_PASSWORD !== settings.DATABASE_APP_PASSWORD) {
    refuse('the database uses another application account')
  }
  const shared = networksWithDatabase(database)
  const appNetworks = Object.keys(app.NetworkSettings.Networks ?? {})
  if (!shared.some((network) => appNetworks.includes(network))) {
    refuse('the application does not reach this database')
  }
}

export function verifyDisposableStack(environment = process.env) {
  const project = environment.PRINTHUB_COMPOSE_PROJECT
  if (!project || !PROJECT_NAME.test(project)) refuse('PRINTHUB_COMPOSE_PROJECT is not set')
  if (project === WORKING_PROJECT) refuse('printhub is the working site')
  const file = environment.PRINTHUB_ENV_FILE
  if (!file || !existsSync(file)) refuse('PRINTHUB_ENV_FILE does not name a settings file')
  if (samePath(file, WORKING_ENV_FILE)) refuse('PRINTHUB_ENV_FILE is the working site settings')
  const settings = readSettings(file)
  for (const name of ['SERVER_URL', 'PAYLOAD_SECRET', 'DATABASE_OWNER_PASSWORD']) {
    if (!settings[name]) refuse(`the settings file has no ${name}`)
  }
  const app = checkTarget(settings.SERVER_URL, project, ['app'], settings)
  if (environment.SECOND_INSTANCE_URL) {
    checkTarget(environment.SECOND_INSTANCE_URL, project, ['app-second'], settings)
  }
  if (environment.PROXY_URL) checkTarget(environment.PROXY_URL, project, ['proxy'], settings)
  checkDatabase(project, settings, app)
  return project
}

export function disposableProject() {
  verifiedProject ??= verifyDisposableStack()
  return verifiedProject
}
