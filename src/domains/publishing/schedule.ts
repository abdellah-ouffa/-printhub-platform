export type Schedule = { startsAt: string | null; endsAt: string | null }

export function isScheduledNow({ startsAt, endsAt }: Schedule, now: Date): boolean {
  const hasStarted = startsAt === null || Date.parse(startsAt) <= now.getTime()
  const hasEnded = endsAt !== null && Date.parse(endsAt) <= now.getTime()
  return hasStarted && !hasEnded
}

export function isScheduleOrdered({ startsAt, endsAt }: Schedule): boolean {
  return startsAt === null || endsAt === null || Date.parse(startsAt) < Date.parse(endsAt)
}
