import { expect, test } from '@playwright/test'
import {
  apiUrl,
  cleanWorkspace,
  current,
  openWorkspace,
  read,
  revisionErrors,
  seedWorkspace,
} from '../support/enquiryWorkspace.js'
import { resetProtection } from '../support/forms.js'
import { race } from '../support/rowLocks.js'
import { BASE_URL, staffApi, uniqueName } from '../support/staff.js'

const SECOND_INSTANCE = process.env.SECOND_INSTANCE_URL

let records
let salesUser
let adminUser
let seed

test.beforeAll(async () => {
  seed = await seedWorkspace()
  ;({ records, salesUser, adminUser } = seed)
})

test.beforeEach(() => resetProtection())

test.afterAll(async () => {
  if (seed) await cleanWorkspace(seed)
})

test('staff save notes, assignment and status by keyboard with a recorded history', async ({
  browser,
}) => {
  const admin = await staffApi('admin')
  const before = await read(admin, records.quote)
  const { context, page, workspace } = await openWorkspace(browser, records.quote)
  try {
    const save = workspace.getByRole('button', { name: 'Enregistrer' })
    await expect(save).toBeDisabled()
    const note = `Rappeler le client — ${uniqueName('note')}`
    await workspace.getByLabel('Statut').selectOption({ label: 'En cours' })
    await workspace.getByLabel('Responsable').selectOption({ label: salesUser.name })
    await workspace.getByLabel('Notes internes').fill(note)
    await expect(workspace.getByText('Modifications non enregistrées.')).toBeVisible()
    await workspace.getByLabel('Notes internes').focus()
    await page.keyboard.press('Tab')
    await expect(save).toBeFocused()
    expect(await save.evaluate((node) => getComputedStyle(node).outlineStyle)).not.toBe('none')
    await page.keyboard.press('Enter')
    await expect(workspace.getByRole('status')).toHaveText('Modifications enregistrées.')
    await expect(workspace.locator('.printhub-enquiry__status')).toHaveText('En cours')
    await expect(workspace.locator('.printhub-enquiry__history')).toContainText(
      `Statut : En cours par ${salesUser.name}`,
    )

    const after = await read(admin, records.quote)
    expect(after).toMatchObject({
      internalNotes: note,
      status: 'in-progress',
      assignedTo: salesUser.id,
      revision: before.revision + 1,
      name: before.name,
      contact: before.contact,
      message: before.message,
      reference: before.reference,
      customer: before.customer,
    })
    expect(after.history.map((entry) => entry.status)).toEqual(['new', 'in-progress'])
  } finally {
    await context.close()
  }
})

test('every API update must name the current revision, single or bulk', async () => {
  const [sales, admin] = await Promise.all([staffApi('sales'), staffApi('admin')])
  const record = records.quote
  const start = await read(admin, record)
  const unchanged = async () => expect(await read(admin, record)).toEqual(start)

  for (const data of [
    { internalNotes: 'Sans version' },
    { internalNotes: 'Version vide', revision: null },
    { internalNotes: 'Version texte', revision: 'abc' },
    { internalNotes: 'Version future', revision: start.revision + 5 },
    { internalNotes: 'Version ancienne', revision: start.revision - 1 },
  ]) {
    const response = await sales.patch(apiUrl(record), { data })
    expect(response.status()).toBe(400)
    expect(revisionErrors(await response.json())).toContain('revision')
    await unchanged()
  }
  const bulkUrl = `/api/quote-requests?where[id][equals]=${record.id}`
  const blindBulk = await sales.patch(bulkUrl, { data: { internalNotes: 'Lot sans version' } })
  expect(blindBulk.status()).toBe(400)
  await unchanged()

  const bulk = await sales.patch(bulkUrl, {
    data: { internalNotes: 'Lot à jour', revision: start.revision },
  })
  expect(bulk.status()).toBe(200)
  expect((await bulk.json()).docs).toHaveLength(1)
  const forged = await sales.patch(apiUrl(record), {
    data: {
      revision: start.revision + 1,
      internalNotes: 'Note après le lot',
      name: 'Nom remplacé',
      contact: 'pirate@example.test',
      message: 'Message remplacé',
      reference: 'PH-FAUX',
      customer: null,
      submissionKey: crypto.randomUUID(),
    },
  })
  expect(forged.status()).toBe(200)
  expect(await read(admin, record)).toMatchObject({
    revision: start.revision + 2,
    internalNotes: 'Note après le lot',
    name: start.name,
    contact: start.contact,
    message: start.message,
    reference: start.reference,
    customer: start.customer,
    submissionKey: start.submissionKey,
  })
})

test.describe('simultaneous staff edits across both application instances', () => {
  test.skip(!SECOND_INSTANCE, 'Set SECOND_INSTANCE_URL to a second application instance.')

  test('a stale save shows both versions and keeps the unsaved draft', async ({ browser }) => {
    const adminSecond = await staffApi('admin', SECOND_INSTANCE)
    const record = records.quote
    const { context, workspace } = await openWorkspace(browser, record)
    try {
      const notes = workspace.getByLabel('Notes internes')
      const draft = `Brouillon de la vente\nà vérifier — ${uniqueName('brouillon')}`
      await notes.fill(draft)
      const newer = `Note de l’administrateur — ${uniqueName('admin')}`
      const accepted = await adminSecond.patch(apiUrl(record), {
        data: { internalNotes: newer, revision: await current(adminSecond, record) },
      })
      expect(accepted.status()).toBe(200)
      const acceptedRevision = (await accepted.json()).doc.revision

      await workspace.getByRole('button', { name: 'Enregistrer' }).click()
      const conflict = workspace.getByRole('alert')
      await expect(conflict).toContainText('Cette demande a été modifiée par une autre personne')
      await expect(conflict.locator('.printhub-enquiry__version').first()).toContainText(newer)
      await expect(conflict.locator('.printhub-enquiry__version').nth(1)).toContainText(
        'Brouillon de la vente',
      )
      await expect(conflict).toBeFocused()
      await expect(notes).toHaveValue(draft)
      await expect(workspace.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
      expect(await read(adminSecond, record)).toMatchObject({
        internalNotes: newer,
        revision: acceptedRevision,
      })

      await conflict
        .getByRole('button', { name: 'Garder mon brouillon sur la version actuelle' })
        .click()
      await expect(workspace.getByRole('status')).toContainText('Version actuelle chargée')
      await expect(notes).toHaveValue(draft)
      await workspace.getByRole('button', { name: 'Enregistrer' }).click()
      await expect(workspace.getByRole('status')).toHaveText('Modifications enregistrées.')
      expect(await read(adminSecond, record)).toMatchObject({
        internalNotes: draft,
        revision: acceptedRevision + 1,
      })

      const reassigned = await adminSecond.patch(apiUrl(record), {
        data: { assignedTo: adminUser.id, revision: acceptedRevision + 1 },
      })
      expect(reassigned.status()).toBe(200)
      await notes.fill('Brouillon abandonné')
      await workspace.getByRole('button', { name: 'Enregistrer' }).click()
      await workspace
        .getByRole('alert')
        .getByRole('button', { name: 'Abandonner mon brouillon' })
        .click()
      await expect(notes).toHaveValue(draft)
      await expect(workspace.getByLabel('Responsable')).toHaveValue(String(adminUser.id))
      expect(await read(adminSecond, record)).toMatchObject({
        internalNotes: draft,
        assignedTo: adminUser.id,
        revision: acceptedRevision + 2,
      })
    } finally {
      await context.close()
    }
  })

  test('simultaneous notes and assignment saves keep exactly one accepted change', async () => {
    const sales = await staffApi('sales', BASE_URL)
    const adminSecond = await staffApi('admin', SECOND_INSTANCE)
    const record = records.contact
    const start = await read(sales, record)
    const responses = await race(
      record.id,
      () =>
        sales.patch(apiUrl(record), {
          data: { internalNotes: 'Version de la vente', revision: start.revision },
        }),
      () =>
        adminSecond.patch(apiUrl(record), {
          data: {
            internalNotes: 'Version de l’administrateur',
            assignedTo: adminUser.id,
            revision: start.revision,
          },
        }),
    )
    expect(responses.map((response) => response.status()).sort()).toEqual([200, 400])
    const loser = responses.find((response) => response.status() === 400)
    expect(revisionErrors(await loser.json())).toContain('revision')
    const salesWon = responses[0].status() === 200
    expect(await read(sales, record)).toMatchObject({
      revision: start.revision + 1,
      internalNotes: salesWon ? 'Version de la vente' : 'Version de l’administrateur',
      assignedTo: salesWon ? start.assignedTo : adminUser.id,
      name: start.name,
      message: start.message,
    })
  })
})
