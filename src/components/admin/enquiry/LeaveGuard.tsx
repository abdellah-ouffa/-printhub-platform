'use client'

import { ConfirmationModal, useModal, useRouteTransition } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import type { WorkspaceCopy } from './copy'

const MODAL_SLUG = 'printhub-enquiry-leave'

type Props = {
  active: boolean
  copy: WorkspaceCopy
  onLeave: () => void
}

function leavingHref(event: MouseEvent): string | null {
  if (event.defaultPrevented || event.button !== 0) return null
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!(anchor instanceof HTMLAnchorElement)) return null
  if ((anchor.target && anchor.target !== '_self') || anchor.hasAttribute('download')) return null
  const next = new URL(anchor.href, window.location.href)
  const here = new URL(window.location.href)
  if (next.origin !== here.origin) return null
  if (next.pathname === here.pathname && next.search === here.search) return null
  return `${next.pathname}${next.search}${next.hash}`
}

export function LeaveGuard({ active, copy, onLeave }: Props) {
  const router = useRouter()
  const { openModal } = useModal()
  const { startRouteTransition } = useRouteTransition()
  const pending = useRef<string | null>(null)

  useEffect(() => {
    if (!active) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    const intercept = (event: MouseEvent) => {
      const href = leavingHref(event)
      if (!href) return
      event.preventDefault()
      event.stopPropagation()
      pending.current = href
      openModal(MODAL_SLUG)
    }
    window.addEventListener('beforeunload', warn)
    document.addEventListener('click', intercept, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      document.removeEventListener('click', intercept, true)
    }
  }, [active, openModal])

  return (
    <ConfirmationModal
      modalSlug={MODAL_SLUG}
      heading={copy.leaveTitle}
      body={copy.leaveText}
      cancelLabel={copy.leaveStay}
      confirmLabel={copy.leaveConfirm}
      onCancel={() => {
        pending.current = null
      }}
      onConfirm={() => {
        const href = pending.current
        pending.current = null
        if (!href) return
        onLeave()
        startRouteTransition(() => router.push(href))
      }}
    />
  )
}
