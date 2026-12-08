import { protectedJson } from '@/components/forms/protectedPost'
import type { AccountResponse } from '@/domains/customers/customerSchemas'

export async function sendAccount(
  purpose: 'signup' | 'login',
  body: Record<string, unknown>,
): Promise<AccountResponse> {
  try {
    const response = await protectedJson(purpose, `/forms/${purpose}`, body)
    return ((await response.json()) as AccountResponse | null) ?? { error: 'server-error' }
  } catch {
    return { error: 'server-error' }
  }
}
