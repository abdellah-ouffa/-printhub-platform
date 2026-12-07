import type { Where } from 'payload'
import { env } from '@/config/env'

export type ContentMode = 'public' | 'preview'

export function listFilter(mode: ContentMode): Where {
  const conditions: Where[] = [{ visibility: { equals: 'visible' } }]
  if (mode === 'public') conditions.push({ _status: { equals: 'published' } })
  if (!env.SHOW_DEMO_CONTENT) conditions.push({ isDemo: { not_equals: true } })
  return { and: conditions }
}

export function detailFilter(mode: ContentMode): Where {
  return mode === 'public' ? listFilter(mode) : {}
}
