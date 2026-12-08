import { protectedJson } from '@/components/forms/protectedPost'

export async function postJson(
  purpose: 'review' | 'newsletter',
  body: Record<string, unknown>,
): Promise<boolean> {
  try {
    const response = await protectedJson(purpose, `/forms/${purpose}`, body)
    return response.ok
  } catch {
    return false
  }
}
