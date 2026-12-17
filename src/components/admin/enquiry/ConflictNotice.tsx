'use client'

import type { Ref } from 'react'
import type { WorkspaceCopy } from './copy'
import type { Draft } from './staffDraft'

type Props = {
  ref: Ref<HTMLDivElement>
  headingId: string
  current: Draft
  draft: Draft
  copy: WorkspaceCopy
  kindLabels: Record<string, string>
  statusLabels: Record<string, string>
  nameOf: (assigned: number | null) => string
  onKeepDraft: () => void
  onDiscardDraft: () => void
}

export function ConflictNotice({
  ref,
  headingId,
  current,
  draft,
  copy,
  kindLabels,
  statusLabels,
  nameOf,
  onKeepDraft,
  onDiscardDraft,
}: Props) {
  const versions = [
    [copy.current, current],
    [copy.yourDraft, draft],
  ] as const
  return (
    <div
      ref={ref}
      className="printhub-enquiry__conflict"
      role="alert"
      tabIndex={-1}
      aria-labelledby={headingId}
    >
      <h3 id={headingId}>{copy.conflictTitle}</h3>
      <p>{copy.conflictText}</p>
      <div className="printhub-enquiry__compare">
        {versions.map(([title, values]) => (
          <div key={title} className="printhub-enquiry__version">
            <h4>{title}</h4>
            <dl>
              <div>
                <dt>{copy.classify}</dt>
                <dd>{kindLabels[values.kind]}</dd>
              </div>
              <div>
                <dt>{copy.status}</dt>
                <dd>{statusLabels[values.status]}</dd>
              </div>
              <div>
                <dt>{copy.assigned}</dt>
                <dd>{nameOf(values.assignedTo)}</dd>
              </div>
              <div>
                <dt>{copy.notes}</dt>
                <dd className="printhub-enquiry__notes-preview" dir="auto">
                  {values.internalNotes || copy.empty}
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
      <div className="printhub-enquiry__actions">
        <button type="button" className="printhub-enquiry__button" onClick={onKeepDraft}>
          {copy.keepDraft}
        </button>
        <button
          type="button"
          className="printhub-enquiry__button printhub-enquiry__button--quiet"
          onClick={onDiscardDraft}
        >
          {copy.useCurrent}
        </button>
      </div>
    </div>
  )
}

export function RestoredNotice({
  copy,
  onDiscard,
}: {
  copy: WorkspaceCopy
  onDiscard: () => void
}) {
  return (
    <div className="printhub-enquiry__restored">
      <p>{copy.restored}</p>
      <button
        type="button"
        className="printhub-enquiry__button printhub-enquiry__button--quiet"
        onClick={onDiscard}
      >
        {copy.discardRestored}
      </button>
    </div>
  )
}
