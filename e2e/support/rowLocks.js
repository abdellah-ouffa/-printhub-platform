import { execFileSync, spawn } from 'node:child_process'
import { expect } from '@playwright/test'
import { testDatabaseContainer } from './forms.js'

const database = (interactive = false) => [
  'exec',
  ...(interactive ? ['-i'] : []),
  testDatabaseContainer(),
  'psql',
  '-qtA',
  '-v',
  'ON_ERROR_STOP=1',
  '-U',
  'printhub_owner',
  '-d',
  'printhub',
]

export function sql(statement) {
  return execFileSync('docker', [...database(), '-c', statement], { encoding: 'utf8' }).trim()
}

export const waitingOn = () =>
  Number(
    sql(`SELECT count(*) FROM pg_stat_activity
      WHERE wait_event_type = 'Lock' AND query ILIKE '%quote_requests%'
        AND cardinality(pg_blocking_pids(pid)) > 0`),
  )

export async function holdRow(id) {
  const session = spawn('docker', database(true), { stdio: ['pipe', 'pipe', 'inherit'] })
  let output = ''
  session.stdout.on('data', (chunk) => {
    output += chunk
  })
  const closed = new Promise((resolve) => session.on('close', resolve))
  session.stdin.write(
    `BEGIN;\nSELECT pg_backend_pid() FROM quote_requests WHERE id = ${id} FOR UPDATE;\n`,
  )
  await expect.poll(() => output.trim()).toMatch(/^\d+$/)
  return {
    release: async () => {
      session.stdin.end('COMMIT;\n')
      expect(await closed).toBe(0)
    },
    abandon: () => session.kill(),
  }
}

export async function holdTransaction(statement) {
  const session = spawn('docker', database(true), { stdio: ['pipe', 'pipe', 'inherit'] })
  let output = ''
  session.stdout.on('data', (chunk) => {
    output += chunk
  })
  const closed = new Promise((resolve) => session.on('close', resolve))
  session.stdin.write(`BEGIN;\n${statement};\nSELECT 'held';\n`)
  await expect.poll(() => output.trim()).toMatch(/held$/)
  return {
    release: async () => {
      session.stdin.end('COMMIT;\n')
      expect(await closed).toBe(0)
    },
    abandon: () => session.kill(),
  }
}

export async function race(id, first, second) {
  const lock = await holdRow(id)
  try {
    expect(waitingOn()).toBe(0)
    const firstResponse = first()
    await expect.poll(waitingOn).toBe(1)
    const secondResponse = second()
    await expect.poll(waitingOn).toBe(2)
    await lock.release()
    return await Promise.all([firstResponse, secondResponse])
  } catch (error) {
    lock.abandon()
    throw error
  }
}
