import type { PayloadRequest } from 'payload'
import { describe, expect, it, vi } from 'vitest'
import {
  afterSave,
  draftKey,
  parseStoredDraft,
  type Base,
  type Draft,
} from '@/components/admin/enquiry/staffDraft'
import { WORKSPACE_COPY } from '@/components/admin/enquiry/copy'
import { ASSIGNEE_REFUSED, assigneeIdOf, validateAssignee } from '@/domains/enquiries/assignee'
import { QuoteRequests } from '@/domains/enquiries/QuoteRequests'

const base: Base = {
  revision: 4,
  kind: 'quote',
  status: 'new',
  assignedTo: null,
  internalNotes: 'Avant',
}
const sent: Draft = { kind: 'quote', status: 'in-progress', assignedTo: 2, internalNotes: 'Envoyé' }
const saved: Base = { ...sent, revision: 5 }

function requestWith(roles: Record<number, string>) {
  const findByID = vi.fn(async ({ id }: { id: number }) =>
    roles[id] ? { id, role: roles[id] } : null,
  )
  return { req: { payload: { findByID } } as unknown as PayloadRequest, findByID }
}

async function validate(value: unknown, previousValue: unknown, roles: Record<number, string>) {
  const { req, findByID } = requestWith(roles)
  const result = await validateAssignee(value, {
    previousValue,
    req,
  } as unknown as Parameters<typeof validateAssignee>[1])
  return { result, findByID }
}

describe('staff draft after a save', () => {
  it('takes the saved values when nothing changed while saving', () => {
    expect(afterSave(sent, sent, saved)).toEqual(sent)
  })

  it('keeps edits made while the save was pending', () => {
    const newer = { ...sent, internalNotes: 'Plus récent', assignedTo: 3 }
    expect(afterSave(newer, sent, saved)).toBe(newer)
  })
})

describe('stored drafts', () => {
  const stored = JSON.stringify({ base, draft: { ...sent } })

  it('restores only a well-formed, unsaved draft', () => {
    expect(parseStoredDraft(stored)).toEqual({ base, draft: sent })
    expect(parseStoredDraft(null)).toBeNull()
    expect(parseStoredDraft('{')).toBeNull()
    expect(parseStoredDraft(JSON.stringify({ base, draft: base }))).toBeNull()
  })

  it('refuses tampered or oversized drafts', () => {
    for (const draft of [
      { ...sent, kind: 'other' },
      { ...sent, status: 'archived' },
      { ...sent, assignedTo: '2' },
      { ...sent, internalNotes: 'x'.repeat(100_001) },
    ]) {
      expect(parseStoredDraft(JSON.stringify({ base, draft }))).toBeNull()
    }
    for (const revision of [-1, 1.5, '4', null]) {
      expect(
        parseStoredDraft(JSON.stringify({ base: { ...base, revision }, draft: sent })),
      ).toBeNull()
    }
  })

  it('separates drafts by staff member and enquiry', () => {
    expect(draftKey(1, 9)).not.toBe(draftKey(2, 9))
    expect(draftKey(1, 9)).not.toBe(draftKey(1, 10))
  })

  it('has every new message in each admin language', () => {
    for (const copy of Object.values(WORKSPACE_COPY)) {
      for (const key of [
        'savedWithNewer',
        'restored',
        'discardRestored',
        'leaveTitle',
        'leaveText',
        'leaveStay',
        'leaveConfirm',
      ] as const) {
        expect(copy[key]).not.toBe('')
      }
    }
  })
})

describe('assignment policy', () => {
  it('reads assignee ids strictly', () => {
    expect(assigneeIdOf(null)).toBeNull()
    expect(assigneeIdOf('')).toBeNull()
    expect(assigneeIdOf(7)).toBe(7)
    expect(assigneeIdOf('7')).toBe(7)
    expect(assigneeIdOf({ id: 7 })).toBe(7)
    for (const value of [0, -1, 1.5, '07', 'abc', true, {}]) {
      expect(assigneeIdOf(value)).toBeUndefined()
    }
  })

  it('accepts administrators, sales staff and clearing', async () => {
    const roles = { 1: 'admin', 2: 'sales', 3: 'editor' }
    expect((await validate(1, null, roles)).result).toBe(true)
    expect((await validate(2, null, roles)).result).toBe(true)
    expect((await validate(null, 2, roles)).result).toBe(true)
  })

  it('refuses editors, unknown users and malformed ids', async () => {
    const roles = { 3: 'editor' }
    expect((await validate(3, null, roles)).result).toBe(ASSIGNEE_REFUSED)
    expect((await validate(999, null, roles)).result).toBe(ASSIGNEE_REFUSED)
    const malformed = await validate('abc', null, roles)
    expect(malformed.result).toBe(ASSIGNEE_REFUSED)
    expect(malformed.findByID).not.toHaveBeenCalled()
  })

  it('looks staff up without access rules but keeps the update transaction', async () => {
    const { findByID } = await validate(2, null, { 2: 'sales' })
    expect(findByID).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'users',
        id: 2,
        overrideAccess: true,
        disableErrors: true,
        select: { role: true },
        req: expect.anything(),
      }),
    )
  })

  it('leaves an unchanged existing assignment alone', async () => {
    const { result, findByID } = await validate(3, 3, { 3: 'editor' })
    expect(result).toBe(true)
    expect(findByID).not.toHaveBeenCalled()
  })

  it('is enforced on the collection field', () => {
    const field = QuoteRequests.fields.find(
      (candidate) => 'name' in candidate && candidate.name === 'assignedTo',
    )
    expect(field).toMatchObject({ validate: validateAssignee })
  })
})
