import { randomUUID } from 'node:crypto'
import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
  Payload,
  PayloadRequest,
} from 'payload'

async function startNewRevision(req: PayloadRequest): Promise<void> {
  await req.payload.updateGlobal({
    slug: 'publication-state',
    data: { revision: randomUUID() },
    req,
  })
}

export async function readRevision(payload: Payload): Promise<string> {
  const { revision } = await payload.findGlobal({ slug: 'publication-state', depth: 0 })
  return revision ?? 'initial'
}

const afterChange: CollectionAfterChangeHook = async ({ doc, req }) => {
  await startNewRevision(req)
  return doc
}

const afterDelete: CollectionAfterDeleteHook = async ({ doc, req }) => {
  await startNewRevision(req)
  return doc
}

export const refreshWebsite = { afterChange: [afterChange], afterDelete: [afterDelete] }

export const refreshWebsiteAfterGlobal: GlobalAfterChangeHook = async ({ doc, req }) => {
  await startNewRevision(req)
  return doc
}
