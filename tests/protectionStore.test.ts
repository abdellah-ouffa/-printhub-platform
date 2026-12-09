import { randomUUID } from 'node:crypto'
import { drizzle } from 'drizzle-orm/node-postgres'
import type { Payload } from 'payload'
import pg from 'pg'
import { afterAll, describe, expect, it } from 'vitest'
import { claimFormToken, clearLimit, consumeLimit, pruneExpired } from '@/domains/protection/store'

const DATABASE_URL = process.env.PROTECTION_TEST_DATABASE_URL
const RULE = { limit: 5, windowSeconds: 600 }
const run = randomUUID().slice(0, 8)

function instance() {
  const pool = new pg.Pool({ connectionString: DATABASE_URL, max: 4 })
  const payload = { db: { drizzle: drizzle(pool) } } as unknown as Payload
  return { pool, payload }
}

describe.skipIf(!DATABASE_URL)('shared protection store', () => {
  const first = instance()
  const second = instance()

  afterAll(async () => {
    await first.pool.query(`DELETE FROM security_rate_limits WHERE bucket LIKE $1`, [
      `test:${run}%`,
    ])
    await first.pool.query(`DELETE FROM security_form_tokens WHERE token_id LIKE $1`, [
      `test:${run}%`,
    ])
    await Promise.all([first.pool.end(), second.pool.end()])
  })

  it('allows exactly the limit across two instances under parallel load', async () => {
    const bucket = `test:${run}:parallel`
    const attempts = Array.from({ length: 24 }, (_, index) =>
      consumeLimit(index % 2 ? first.payload : second.payload, bucket, RULE),
    )
    const results = await Promise.all(attempts)
    expect(results.filter((result) => result.allowed)).toHaveLength(RULE.limit)
  })

  it('carries part of the previous window into the next one', async () => {
    const bucket = `test:${run}:sliding`
    await first.pool.query(
      `INSERT INTO security_rate_limits VALUES ($1, now() - interval '900 seconds', 10, 0, now() + interval '300 seconds')`,
      [bucket],
    )
    const { estimate, allowed } = await consumeLimit(second.payload, bucket, RULE)
    expect(estimate).toBeGreaterThan(5.9)
    expect(estimate).toBeLessThan(6.1)
    expect(allowed).toBe(false)
  })

  it('starts over once a bucket is cleared', async () => {
    const bucket = `test:${run}:cleared`
    for (let attempt = 0; attempt < RULE.limit + 1; attempt += 1) {
      await consumeLimit(first.payload, bucket, RULE)
    }
    expect((await consumeLimit(first.payload, bucket, RULE)).allowed).toBe(false)
    await clearLimit(second.payload, bucket)
    expect((await consumeLimit(first.payload, bucket, RULE)).allowed).toBe(true)
  })

  it('lets only one parallel request use a token', async () => {
    const token = `test:${run}:single`
    const expiresAt = new Date(Date.now() + 60_000)
    const claims = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        claimFormToken(index % 2 ? first.payload : second.payload, token, null, expiresAt),
      ),
    )
    expect(claims.filter(Boolean)).toHaveLength(1)
  })

  it('lets a retry of the same quote reuse its token but not another quote', async () => {
    const token = `test:${run}:quote`
    const expiresAt = new Date(Date.now() + 60_000)
    const key = randomUUID()
    expect(await claimFormToken(first.payload, token, key, expiresAt)).toBe(true)
    expect(await claimFormToken(second.payload, token, key, expiresAt)).toBe(true)
    expect(await claimFormToken(second.payload, token, randomUUID(), expiresAt)).toBe(false)
    expect(await claimFormToken(second.payload, token, null, expiresAt)).toBe(false)
  })

  it('removes expired entries and keeps live ones', async () => {
    const expired = `test:${run}:expired`
    const live = `test:${run}:live`
    await first.pool.query(
      `INSERT INTO security_rate_limits VALUES
        ($1, now() - interval '2 hours', 1, 0, now() - interval '1 minute'),
        ($2, now(), 1, 0, now() + interval '1 hour')`,
      [expired, live],
    )
    await first.pool.query(
      `INSERT INTO security_form_tokens VALUES ($1, NULL, now() - interval '1 minute')`,
      [expired],
    )
    expect(await pruneExpired(second.payload)).toBeGreaterThanOrEqual(2)
    const { rows } = await first.pool.query(
      `SELECT bucket FROM security_rate_limits WHERE bucket = ANY($1)`,
      [[expired, live]],
    )
    expect(rows.map((row) => row.bucket)).toEqual([live])
    const tokens = await first.pool.query(
      `SELECT 1 FROM security_form_tokens WHERE token_id = $1`,
      [expired],
    )
    expect(tokens.rowCount).toBe(0)
  })

  it('fails closed when the store cannot be reached', async () => {
    const pool = new pg.Pool({
      connectionString: 'postgres://nobody:nothing@127.0.0.1:1/none',
      connectionTimeoutMillis: 500,
    })
    const payload = { db: { drizzle: drizzle(pool) } } as unknown as Payload
    await expect(consumeLimit(payload, `test:${run}:down`, RULE)).rejects.toMatchObject({
      name: 'ProtectionUnavailableError',
    })
    await pool.end()
  })
})
