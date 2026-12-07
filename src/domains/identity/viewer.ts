import config from '@payload-config'
import { draftMode, headers } from 'next/headers'
import { getPayload } from 'payload'
import { cache } from 'react'
import { hasRole, STAFF_ROLES } from './access'

export async function isStaffRequest(requestHeaders: Headers): Promise<boolean> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: requestHeaders })
  return hasRole({ user }, ...STAFF_ROLES)
}

export const isPreviewing = cache(async (): Promise<boolean> => {
  const { isEnabled } = await draftMode()
  return isEnabled && isStaffRequest(await headers())
})
