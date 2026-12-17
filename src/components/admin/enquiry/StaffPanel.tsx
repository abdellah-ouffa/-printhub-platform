'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import {
  allowsStatus,
  STATUSES,
  SUBMITTED_KINDS,
  UNCLASSIFIED,
  type EnquiryStatus,
  type StoredKind,
} from '@/domains/enquiries/enquiryKinds'
import { ConflictNotice, RestoredNotice } from './ConflictNotice'
import type { WorkspaceCopy } from './copy'
import { LeaveGuard } from './LeaveGuard'
import {
  afterSave,
  baseOf,
  draftKey,
  draftOf,
  fieldErrors,
  parseStoredDraft,
  readStorage,
  sameDraft,
  writeStorage,
  type Base,
  type Draft,
  type ErrorBody,
} from './staffDraft'

export type { Draft } from './staffDraft'

type Phase =
  | { name: 'idle' }
  | { name: 'saving' }
  | { name: 'saved' }
  | { name: 'rebased' }
  | { name: 'conflict'; latest: Base }
  | { name: 'error'; message: string }

type Props = {
  id: number
  userId: number
  apiRoute: string
  initial: Base
  staff: { id: number; name: string }[]
  copy: WorkspaceCopy
  kindLabels: Record<string, string>
  statusLabels: Record<string, string>
}

const subscribeNever = () => () => {}

function statusMessage(phase: Phase, dirty: boolean, copy: WorkspaceCopy): string {
  if (phase.name === 'saving') return copy.saving
  if (phase.name === 'saved') return dirty ? copy.savedWithNewer : copy.saved
  if (phase.name === 'rebased') return copy.rebased
  if (phase.name === 'error') return phase.message
  return dirty ? copy.unsaved : ''
}

export function StaffPanel(props: Props) {
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  )
  return <StaffEditor key={hydrated ? 'client' : 'server'} {...props} hydrated={hydrated} />
}

function StaffEditor({
  id,
  userId,
  apiRoute,
  initial,
  staff,
  copy,
  kindLabels,
  statusLabels,
  hydrated,
}: Props & { hydrated: boolean }) {
  const router = useRouter()
  const fieldId = useId()
  const storageKey = draftKey(userId, id)
  const [start] = useState(() => (hydrated ? parseStoredDraft(readStorage(storageKey)) : null))
  const [base, setBase] = useState<Base>(start?.base ?? initial)
  const [draft, setDraft] = useState<Draft>(start?.draft ?? draftOf(initial))
  const [phase, setPhase] = useState<Phase>({ name: 'idle' })
  const [restored, setRestored] = useState(Boolean(start))
  const conflictRef = useRef<HTMLDivElement>(null)
  const savingRef = useRef(false)
  const leavingRef = useRef(false)
  const dirty = !sameDraft(draft, draftOf(base))
  const url = `${apiRoute}/quote-requests/${id}?depth=0`

  useEffect(() => {
    if (!hydrated || leavingRef.current) return
    writeStorage(storageKey, dirty ? JSON.stringify({ base, draft }) : null)
  }, [hydrated, storageKey, dirty, base, draft])

  useEffect(() => {
    if (phase.name === 'conflict') conflictRef.current?.focus()
  }, [phase.name])

  const nameOf = (assigned: number | null) =>
    assigned === null
      ? copy.unassigned
      : (staff.find((member) => member.id === assigned)?.name ?? `#${assigned}`)

  async function loadLatest(): Promise<Base | null> {
    try {
      const response = await fetch(url, { credentials: 'same-origin' })
      return response.ok ? baseOf(await response.json()) : null
    } catch {
      return null
    }
  }

  async function save() {
    if (savingRef.current) return
    savingRef.current = true
    try {
      await submit(draft)
    } finally {
      savingRef.current = false
    }
  }

  async function submit(sent: Draft) {
    setPhase({ name: 'saving' })
    const body: Record<string, unknown> = {
      revision: base.revision,
      status: sent.status,
      assignedTo: sent.assignedTo,
      internalNotes: sent.internalNotes,
    }
    if (base.kind === UNCLASSIFIED && sent.kind !== UNCLASSIFIED) body.kind = sent.kind
    let response: Response
    try {
      response = await fetch(url, {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
    } catch {
      setPhase({ name: 'error', message: copy.failed })
      return
    }
    const json = (await response.json().catch(() => ({}))) as ErrorBody & {
      doc?: Record<string, unknown>
    }
    if (response.ok && json.doc) {
      const saved = baseOf(json.doc)
      setBase(saved)
      setDraft((current) => afterSave(current, sent, saved))
      setRestored(false)
      setPhase({ name: 'saved' })
      router.refresh()
      return
    }
    if (response.status === 401 || response.status === 403) {
      setPhase({ name: 'error', message: copy.denied })
      return
    }
    const errors = fieldErrors(json)
    if (errors.some((error) => error.path === 'revision')) {
      const latest = await loadLatest()
      setPhase(
        latest ? { name: 'conflict', latest } : { name: 'error', message: copy.reloadFailed },
      )
      router.refresh()
      return
    }
    const message = errors
      .map((error) => error.message)
      .filter(Boolean)
      .join(' ')
    setPhase({ name: 'error', message: message || copy.failed })
  }

  function keepDraft(latest: Base) {
    setBase(latest)
    setDraft((current) => ({
      ...current,
      kind: latest.kind === UNCLASSIFIED ? current.kind : latest.kind,
    }))
    setPhase({ name: 'rebased' })
  }

  function discardDraft(latest: Base) {
    setBase(latest)
    setDraft(draftOf(latest))
    setRestored(false)
    setPhase({ name: 'idle' })
  }

  function leaveWithoutSaving() {
    leavingRef.current = true
    writeStorage(storageKey, null)
  }

  const canClassify = base.kind === UNCLASSIFIED
  const effectiveKind = canClassify ? draft.kind : base.kind
  const statuses = STATUSES.filter(
    (status) => allowsStatus(effectiveKind, status) || status === draft.status,
  )
  const message = statusMessage(phase, dirty, copy)

  return (
    <section
      className="printhub-enquiry__card printhub-enquiry__staff"
      aria-labelledby={`${fieldId}-title`}
    >
      <h2 id={`${fieldId}-title`}>{copy.staff}</h2>
      <LeaveGuard active={dirty} copy={copy} onLeave={leaveWithoutSaving} />
      {restored && dirty && phase.name !== 'conflict' ? (
        <RestoredNotice copy={copy} onDiscard={() => discardDraft(initial)} />
      ) : null}
      {phase.name === 'conflict' ? (
        <ConflictNotice
          ref={conflictRef}
          headingId={`${fieldId}-conflict`}
          current={draftOf(phase.latest)}
          draft={draft}
          copy={copy}
          kindLabels={kindLabels}
          statusLabels={statusLabels}
          nameOf={nameOf}
          onKeepDraft={() => keepDraft(phase.latest)}
          onDiscardDraft={() => discardDraft(phase.latest)}
        />
      ) : null}
      <form
        className="printhub-enquiry__form"
        aria-busy={phase.name === 'saving'}
        onSubmit={(event) => {
          event.preventDefault()
          if (dirty && phase.name !== 'saving' && phase.name !== 'conflict') void save()
        }}
      >
        {canClassify ? (
          <div className="printhub-enquiry__field">
            <label htmlFor={`${fieldId}-kind`}>{copy.classify}</label>
            <select
              id={`${fieldId}-kind`}
              value={draft.kind}
              onChange={(event) => {
                const kind = event.target.value as StoredKind
                setDraft((current) => ({ ...current, kind }))
              }}
            >
              <option value={UNCLASSIFIED}>{copy.keepUnclassified}</option>
              {SUBMITTED_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {kindLabels[kind]}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="printhub-enquiry__field">
          <label htmlFor={`${fieldId}-status`}>{copy.status}</label>
          <select
            id={`${fieldId}-status`}
            value={draft.status}
            onChange={(event) => {
              const status = event.target.value as EnquiryStatus
              setDraft((current) => ({ ...current, status }))
            }}
          >
            {statuses.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </div>
        <div className="printhub-enquiry__field">
          <label htmlFor={`${fieldId}-assigned`}>{copy.assigned}</label>
          <select
            id={`${fieldId}-assigned`}
            value={draft.assignedTo === null ? '' : String(draft.assignedTo)}
            onChange={(event) => {
              const assignedTo = event.target.value === '' ? null : Number(event.target.value)
              setDraft((current) => ({ ...current, assignedTo }))
            }}
          >
            <option value="">{copy.unassigned}</option>
            {staff.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
        </div>
        <div className="printhub-enquiry__field">
          <label htmlFor={`${fieldId}-notes`}>{copy.notes}</label>
          <textarea
            id={`${fieldId}-notes`}
            dir="auto"
            rows={6}
            value={draft.internalNotes}
            aria-describedby={`${fieldId}-notes-hint`}
            onChange={(event) => {
              const internalNotes = event.target.value
              setDraft((current) => ({ ...current, internalNotes }))
            }}
          />
          <p id={`${fieldId}-notes-hint`} className="printhub-enquiry__hint">
            {copy.notesHint}
          </p>
        </div>
        <div className="printhub-enquiry__actions">
          <button
            type="submit"
            className="printhub-enquiry__button"
            disabled={!dirty || phase.name === 'saving' || phase.name === 'conflict'}
          >
            {phase.name === 'saving' ? copy.saving : copy.save}
          </button>
          <p
            className={`printhub-enquiry__state printhub-enquiry__state--${phase.name}`}
            role="status"
            aria-live="polite"
          >
            {message}
          </p>
        </div>
      </form>
    </section>
  )
}
