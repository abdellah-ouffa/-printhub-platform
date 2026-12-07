import { describe, expect, it, vi } from 'vitest'
import { createRevisionCache } from '@/domains/publishing/revisionCache'

describe('revision cache', () => {
  it('reuses a result until the content revision changes', async () => {
    const loadCached = createRevisionCache<number>(10)
    const load = vi.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2)
    expect(await loadCached({ key: 'fr', revision: 'a', load })).toBe(1)
    expect(await loadCached({ key: 'fr', revision: 'a', load })).toBe(1)
    expect(await loadCached({ key: 'fr', revision: 'b', load })).toBe(2)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('does not let a slow outdated read replace newer content', async () => {
    const loadCached = createRevisionCache<string>(10)
    const slow = Promise.withResolvers<string>()
    const outdated = loadCached({ key: 'fr', revision: 'a', load: () => slow.promise })
    const load = vi.fn().mockResolvedValue('new')
    await loadCached({ key: 'fr', revision: 'b', load })
    slow.resolve('old')
    await outdated
    expect(await loadCached({ key: 'fr', revision: 'b', load })).toBe('new')
    expect(load).toHaveBeenCalledTimes(1)
  })

  it('forgets failures and stays within its size limit', async () => {
    const loadCached = createRevisionCache<string>(1)
    const failing = () => Promise.reject(new Error('offline'))
    await expect(loadCached({ key: 'fr', revision: 'a', load: failing })).rejects.toThrow()
    const load = vi.fn().mockResolvedValue('ready')
    await loadCached({ key: 'fr', revision: 'a', load })
    await loadCached({ key: 'ar', revision: 'a', load })
    await loadCached({ key: 'fr', revision: 'a', load })
    expect(load).toHaveBeenCalledTimes(3)
  })
})
