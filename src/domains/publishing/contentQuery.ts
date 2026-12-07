import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { cache } from 'react'
import { isPreviewing } from '@/domains/identity/viewer'
import { readRevision } from './contentRevision'
import type { ContentMode } from './publicFilter'
import { createRevisionCache } from './revisionCache'

const MAX_CACHED_RESULTS = 500

type ContentSource = { payload: Payload; mode: ContentMode }

const revisionForRequest = cache(async () => readRevision(await getPayload({ config })))

export function contentQuery<Parameters extends string[], Result>(
  load: (source: ContentSource, ...parameters: Parameters) => Promise<Result>,
): (...parameters: Parameters) => Promise<Result> {
  const loadCached = createRevisionCache<Result>(MAX_CACHED_RESULTS)

  return async (...parameters) => {
    const payload = await getPayload({ config })
    if (await isPreviewing()) return load({ payload, mode: 'preview' }, ...parameters)
    return loadCached({
      key: JSON.stringify(parameters),
      revision: await revisionForRequest(),
      load: () => load({ payload, mode: 'public' }, ...parameters),
    })
  }
}
