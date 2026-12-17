import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import nodemailer, { type SendMailOptions } from 'nodemailer'
import type { Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import type { Attachment } from '@/domains/enquiries/attachments'
import type { EnquiryInput } from '@/domains/enquiries/quoteSchema'
import { reserveBudget } from '@/domains/notifications/budget'
import { PROVIDER_PAUSE_SECONDS } from '@/domains/notifications/worker'
import { DATABASE_URL, instance } from './notificationDb'
import { context, drain, TEAM } from './notificationWorkerContext'

type Submit = (payload: Payload, input: EnquiryInput, files: Attachment[]) => Promise<string>

const MARK = `FAULT-${randomUUID().slice(0, 8)}`
const PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj<<>>endobj\nxref\n0 1\n0000000000 65535 f \ntrailer<<>>\nstartxref\n9\n%%EOF\n',
)
const SALES = { collection: 'users', id: 1, role: 'sales', email: 'sales@example.test' }
const EDITOR = { ...SALES, role: 'editor' }

const files = (count: number): Attachment[] =>
  Array.from({ length: count }, () => ({
    data: PDF,
    mimetype: 'application/pdf',
    name: `${randomUUID()}.pdf`,
    size: PDF.length,
  }))

const QUOTA_REPLY =
  '550 Domain printhub.example has exceeded the max emails per hour (10/10 (100%)) allowed.  Message discarded.'

async function closedPort(): Promise<number> {
  const server = createServer()
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as { port: number }
  await new Promise((resolve) => server.close(resolve))
  return port
}

describe.skipIf(!DATABASE_URL)('enquiry intake under delivery and storage faults', () => {
  const store = instance()
  const started = new Date()
  let payload: Payload
  let submit: Submit
  let directory: string
  let savedSettings: {
    enabled?: boolean | null
    locale?: string | null
    quoteRecipients?: string | null
    contactRecipients?: string | null
  }
  const quoteIds: number[] = []

  const input = (name: string, submissionKey: string = randomUUID()): EnquiryInput => ({
    kind: 'quote',
    submissionKey: submissionKey as EnquiryInput['submissionKey'],
    locale: 'fr',
    service: null,
    name,
    contact: 'client@example.test',
    category: null,
    image: null,
    dimensions: '3 x 2 m',
    quantity: 50,
    deadline: 'flexible',
    preferredDate: null,
    message: 'Plans joints',
  })

  const onDisk = (attachments: Attachment[]) =>
    attachments.map((attachment) => existsSync(path.join(directory, attachment.name)))

  async function stored(reference: string) {
    const { rows } = await store.pool.query(
      `SELECT q.id, (SELECT count(*)::int FROM enquiry_artwork a WHERE a.quote_id = q.id) AS artwork,
         (SELECT count(*)::int FROM notification_events e WHERE e.quote_request_id = q.id) AS events,
         (SELECT count(*)::int FROM notification_deliveries d JOIN notification_events e
           ON e.id = d.event_id WHERE e.quote_request_id = q.id) AS deliveries
       FROM quote_requests q WHERE q.reference = $1`,
      [reference],
    )
    return rows as { id: number; artwork: number; events: number; deliveries: number }[]
  }

  async function bySubmission(submissionKey: string) {
    const { rows } = await store.pool.query(
      `SELECT count(*)::int AS total FROM quote_requests WHERE submission_key = $1`,
      [submissionKey],
    )
    return Number(rows[0].total)
  }

  beforeAll(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'printhub-artwork-'))
    process.env.DATABASE_URL = DATABASE_URL
    process.env.ARTWORK_DIR = directory
    vi.resetModules()
    const { getPayload } = await import('payload')
    const config = (await import('@/payload.config')).default
    payload = await getPayload({ config })
    submit = (await import('@/domains/enquiries/submitQuote')).submitEnquiry
    const current = await payload.findGlobal({ slug: 'notification-settings', depth: 0 })
    savedSettings = {
      enabled: current.enabled,
      locale: current.locale,
      quoteRecipients: current.quoteRecipients,
      contactRecipients: current.contactRecipients,
    }
    await payload.updateGlobal({
      slug: 'notification-settings',
      data: {
        enabled: true,
        locale: 'fr',
        quoteRecipients: TEAM.join('\n'),
        contactRecipients: '',
      },
    })
    await store.pool.query(`
      CREATE OR REPLACE FUNCTION printhub_test_fault() RETURNS trigger AS $$
      DECLARE customer text;
      BEGIN
        IF TG_TABLE_NAME = 'enquiry_artwork' THEN
          SELECT name INTO customer FROM quote_requests WHERE id = NEW.quote_id;
          IF customer = '${MARK}-second-file'
            AND EXISTS (SELECT 1 FROM enquiry_artwork WHERE quote_id = NEW.quote_id) THEN
            RAISE EXCEPTION 'test fault after first file';
          END IF;
        ELSE
          SELECT name INTO customer FROM quote_requests WHERE id = NEW.quote_request_id;
          IF customer = '${MARK}-event' THEN RAISE EXCEPTION 'test fault on event'; END IF;
        END IF;
        RETURN NEW;
      END $$ LANGUAGE plpgsql;
      CREATE TRIGGER printhub_test_artwork_fault BEFORE INSERT ON enquiry_artwork
        FOR EACH ROW EXECUTE FUNCTION printhub_test_fault();
      CREATE TRIGGER printhub_test_event_fault BEFORE INSERT ON notification_events
        FOR EACH ROW EXECUTE FUNCTION printhub_test_fault();
    `)
  }, 120_000)

  afterAll(async () => {
    await store.pool.query(`
      DROP TRIGGER IF EXISTS printhub_test_artwork_fault ON enquiry_artwork;
      DROP TRIGGER IF EXISTS printhub_test_event_fault ON notification_events;
      DROP FUNCTION IF EXISTS printhub_test_fault();
    `)
    if (payload) {
      await payload.updateGlobal({
        slug: 'notification-settings',
        data: savedSettings as Parameters<Payload['updateGlobal']>[0]['data'],
      })
      await payload.destroy()
    }
    await store.pool.query(`DELETE FROM enquiry_artwork WHERE quote_id = ANY($1::int[])`, [
      quoteIds,
    ])
    await store.pool.query(
      `DELETE FROM notification_events WHERE quote_request_id = ANY($1::int[])`,
      [quoteIds],
    )
    await store.pool.query(`DELETE FROM quote_requests WHERE id = ANY($1::int[])`, [quoteIds])
    await store.pool.query(
      `DELETE FROM mail_provider_holds WHERE reason = 'provider-quota' AND held_from >= $1`,
      [started],
    )
    await store.pool.end()
    await rm(directory, { recursive: true, force: true })
  })

  let kept: { reference: string; attachments: Attachment[]; submissionKey: string }

  it('keeps a request and all its files when the sending server is down or over quota', async () => {
    const attachments = files(3)
    const submissionKey = randomUUID()
    const reference = await submit(payload, input(`${MARK}-kept`, submissionKey), attachments)
    kept = { reference, attachments, submissionKey }
    const [row] = await stored(reference)
    quoteIds.push(row!.id)
    expect(row).toMatchObject({ artwork: 3, events: 1, deliveries: 2 })
    expect(onDisk(attachments)).toEqual([true, true, true])

    const visible = await payload.find({
      collection: 'enquiry-artwork',
      where: { quote: { equals: row!.id } },
      overrideAccess: false,
      user: SALES,
      depth: 0,
    })
    expect(visible.docs.map((doc) => doc.filename).sort()).toEqual(
      attachments.map((attachment) => attachment.name).sort(),
    )
    await expect(
      payload.find({
        collection: 'enquiry-artwork',
        where: { quote: { equals: row!.id } },
        overrideAccess: false,
        user: EDITOR,
      }),
    ).rejects.toThrow()

    let offset = 0
    const clock = () => new Date(Date.now() + offset * 1000)
    const reserve = (count: number) =>
      reserveBudget(store.db, {
        now: clock(),
        limits: [{ windowSeconds: 3600, limit: 1000 }],
        count,
        purpose: 'test',
      })
    const unreachable = nodemailer.createTransport({
      host: '127.0.0.1',
      port: await closedPort(),
      secure: false,
      connectionTimeout: 2000,
    })
    const down = context(store.db, {
      clock,
      reserve,
      send: (mail) => unreachable.sendMail(mail as SendMailOptions),
    })
    await drain(down.ctx)
    const deliveryRows = () =>
      store.pool.query(
        `SELECT d.status, d.attempts, d.last_error FROM notification_deliveries d
         JOIN notification_events e ON e.id = d.event_id
         WHERE e.quote_request_id = $1 ORDER BY d.recipient`,
        [row!.id],
      )
    expect((await deliveryRows()).rows).toEqual([
      { status: 'retry', attempts: 1, last_error: 'connection' },
      { status: 'retry', attempts: 1, last_error: 'connection' },
    ])

    offset += 3600
    const limited = context(store.db, {
      clock,
      reserve,
      send: async () => {
        throw Object.assign(new Error('quota'), { responseCode: 550, response: QUOTA_REPLY })
      },
    })
    await drain(limited.ctx)
    expect((await deliveryRows()).rows).toEqual([
      { status: 'queued', attempts: 1, last_error: 'provider-quota' },
      { status: 'queued', attempts: 1, last_error: 'provider-quota' },
    ])

    offset += PROVIDER_PAUSE_SECONDS
    const recovered = context(store.db, { clock, reserve })
    await drain(recovered.ctx)
    expect(recovered.sendMail).toHaveBeenCalledTimes(2)
    expect((await deliveryRows()).rows.map((delivery) => delivery.status)).toEqual([
      'accepted',
      'accepted',
    ])
    expect(onDisk(attachments)).toEqual([true, true, true])
    expect(await stored(reference)).toEqual([row])
  })

  it('returns the same reference when an unchanged retry follows a lost response', async () => {
    const again = files(3)
    const reference = await submit(payload, input(`${MARK}-kept`, kept.submissionKey), again)
    expect(reference).toBe(kept.reference)
    expect(await bySubmission(kept.submissionKey)).toBe(1)
    expect((await stored(reference))[0]).toMatchObject({ artwork: 3, events: 1, deliveries: 2 })
    expect(onDisk(again)).toEqual([false, false, false])
    expect(onDisk(kept.attachments)).toEqual([true, true, true])
  })

  it('settles simultaneous identical submissions on one request and one set of files', async () => {
    const submissionKey = randomUUID()
    const first = files(2)
    const second = files(2)
    const references = await Promise.all([
      submit(payload, input(`${MARK}-race`, submissionKey), first),
      submit(payload, input(`${MARK}-race`, submissionKey), second),
    ])
    expect(references[0]).toBe(references[1])
    const [row] = await stored(references[0])
    quoteIds.push(row!.id)
    expect(row).toMatchObject({ artwork: 2, events: 1, deliveries: 2 })
    const winners = [onDisk(first), onDisk(second)].map((flags) => flags.every(Boolean))
    expect(winners.sort()).toEqual([false, true])
    expect([...onDisk(first), ...onDisk(second)].filter(Boolean)).toHaveLength(2)
  })

  it('rolls back and removes written files when a later file cannot be recorded', async () => {
    const attachments = files(2)
    const submissionKey = randomUUID()
    await expect(
      submit(payload, input(`${MARK}-second-file`, submissionKey), attachments),
    ).rejects.toThrow()
    expect(await bySubmission(submissionKey)).toBe(0)
    expect(onDisk(attachments)).toEqual([false, false])
    expect(onDisk(kept.attachments)).toEqual([true, true, true])
  })

  it('reports a storage failure instead of saving a request without its files', async () => {
    const attachments = files(2)
    const submissionKey = randomUUID()
    const artwork = payload.collections['enquiry-artwork'].config.upload
    const blocker = path.join(directory, `${MARK}-blocker`)
    await writeFile(blocker, 'not a directory')
    artwork.staticDir = path.join(blocker, 'artwork')
    try {
      await expect(
        submit(payload, input(`${MARK}-storage`, submissionKey), attachments),
      ).rejects.toThrow()
    } finally {
      artwork.staticDir = directory
      await rm(blocker, { force: true })
    }
    expect(await bySubmission(submissionKey)).toBe(0)
    expect(onDisk(kept.attachments)).toEqual([true, true, true])
  })

  it('rolls back the request and its files when the notification event cannot be saved', async () => {
    const attachments = files(2)
    const submissionKey = randomUUID()
    await expect(
      submit(payload, input(`${MARK}-event`, submissionKey), attachments),
    ).rejects.toThrow()
    expect(await bySubmission(submissionKey)).toBe(0)
    expect(onDisk(attachments)).toEqual([false, false])
    expect(onDisk(kept.attachments)).toEqual([true, true, true])
    const known = new Set(
      (await store.pool.query(`SELECT filename FROM enquiry_artwork`)).rows.map((r) => r.filename),
    )
    const orphans = (await readdir(directory)).filter((name) => !known.has(name))
    expect(orphans).toEqual([])
  })
})
