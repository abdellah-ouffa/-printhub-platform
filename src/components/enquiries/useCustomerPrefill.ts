'use client'

import { useEffect, useRef } from 'react'

type CustomerSummary = { name?: string; email?: string; phone?: string | null }

function fillEmpty(form: HTMLFormElement, name: string, value: string | null | undefined) {
  const field = form.elements.namedItem(name)
  if (value && field instanceof HTMLInputElement && !field.value) field.value = value
}

export function useCustomerPrefill() {
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/customers/me', { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { user?: CustomerSummary | null } | null) => {
        const customer = body?.user
        if (!customer || !form.current) return
        fillEmpty(form.current, 'name', customer.name)
        fillEmpty(form.current, 'contact', customer.email ?? customer.phone)
      })
      .catch(() => null)
    return () => controller.abort()
  }, [])

  return form
}
