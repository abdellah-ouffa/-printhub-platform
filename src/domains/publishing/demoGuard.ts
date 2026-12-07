import { APIError, type CollectionBeforeChangeHook } from 'payload'
import { env } from '@/config/env'

export const blockDemoPublishing: CollectionBeforeChangeHook = ({ data, originalDoc }) => {
  const isDemo = data.isDemo ?? originalDoc?.isDemo ?? false
  const status = data._status ?? originalDoc?._status
  if (isDemo && status === 'published' && !env.SHOW_DEMO_CONTENT) {
    throw new APIError(
      'Un contenu de démonstration ne peut pas être publié dans cet environnement.',
      409,
      undefined,
      true,
    )
  }
  return data
}
