type Window = { startedAt: number; count: number }
type Limit = { maximum: number; windowMs: number }

const MAX_TRACKED_VISITORS = 10_000

export function createRateLimiter({ maximum, windowMs }: Limit) {
  const windows = new Map<string, Window>()

  return function isAllowed(visitor: string, now: number): boolean {
    const current = windows.get(visitor)
    if (!current || now - current.startedAt >= windowMs) {
      if (windows.size >= MAX_TRACKED_VISITORS) windows.clear()
      windows.set(visitor, { startedAt: now, count: 1 })
      return true
    }
    current.count += 1
    return current.count <= maximum
  }
}

export function visitorKey(headers: Headers): string {
  return headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'direct'
}
