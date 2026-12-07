import { APIError, type CollectionBeforeChangeHook } from 'payload'

type ClientState = { isDemo?: boolean | null; status?: string | null; approved?: boolean | null }

export function isMissingClientApproval({ isDemo, status, approved }: ClientState): boolean {
  return status === 'published' && !isDemo && !approved
}

export const requireClientApproval: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const merged = { ...originalDoc, ...data }
  const state = {
    isDemo: merged.isDemo,
    status: merged._status,
    approved: merged.publicationApproval?.approved,
  }
  if (isMissingClientApproval(state)) {
    throw new APIError(
      'L’accord du client doit être enregistré avant la publication.',
      400,
      undefined,
      true,
    )
  }
  return data
}
