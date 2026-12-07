type CachedLoad<Result> = { key: string; revision: string; load: () => Promise<Result> }

export function createRevisionCache<Result>(maximumEntries: number) {
  const entries = new Map<string, { revision: string; result: Promise<Result> }>()

  return function loadCached({ key, revision, load }: CachedLoad<Result>): Promise<Result> {
    const existing = entries.get(key)
    if (existing?.revision === revision) return existing.result
    const result = load()
    entries.delete(key)
    entries.set(key, { revision, result })
    result.catch(() => {
      if (entries.get(key)?.result === result) entries.delete(key)
    })
    const [oldestKey] = entries.keys()
    if (entries.size > maximumEntries && oldestKey !== undefined) entries.delete(oldestKey)
    return result
  }
}
