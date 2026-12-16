export const MAX_RECIPIENTS = 5
const MAX_ADDRESS_LENGTH = 254
const ADDRESS_PATTERN =
  /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9-]{1,63}(\.[A-Za-z0-9-]{1,63})+$/

export type RecipientProblem = 'invalid' | 'duplicate' | 'too-many'
export type RecipientList = { addresses: string[]; problems: RecipientProblem[] }

export function normalizeAddress(value: string): string {
  return value.trim().toLowerCase()
}

export function isPlainAddress(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > MAX_ADDRESS_LENGTH) return false
  if (!ADDRESS_PATTERN.test(value)) return false
  const domain = value.slice(value.indexOf('@') + 1)
  return domain.split('.').every((label) => !label.startsWith('-') && !label.endsWith('-'))
}

export function parseRecipientList(text: unknown, max = MAX_RECIPIENTS): RecipientList {
  if (typeof text !== 'string') return { addresses: [], problems: [] }
  const entries = text
    .split(/[\n,;]+/)
    .map(normalizeAddress)
    .filter(Boolean)
  const problems = new Set<RecipientProblem>()
  const addresses: string[] = []
  for (const entry of entries) {
    if (!isPlainAddress(entry)) problems.add('invalid')
    else if (addresses.includes(entry)) problems.add('duplicate')
    else addresses.push(entry)
  }
  if (addresses.length > max) problems.add('too-many')
  return { addresses: problems.size ? [] : addresses, problems: [...problems] }
}
