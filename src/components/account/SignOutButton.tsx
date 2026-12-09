'use client'

import { useState } from 'react'
import { LoadingDots } from '../LoadingDots'

type SignOutButtonProps = { label: string; accountPath: string }

export function SignOutButton({ label, accountPath }: SignOutButtonProps) {
  const [isLeaving, setIsLeaving] = useState(false)

  const signOut = async () => {
    if (isLeaving) return
    setIsLeaving(true)
    await fetch('/api/customers/logout', { method: 'POST' }).catch(() => null)
    window.location.assign(accountPath)
  }

  return (
    <button
      className="btn btn--line account__signout"
      type="button"
      onClick={signOut}
      aria-busy={isLeaving}
    >
      {label}
      {isLeaving && <LoadingDots />}
    </button>
  )
}
