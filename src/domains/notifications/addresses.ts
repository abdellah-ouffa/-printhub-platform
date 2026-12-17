export const MAX_RECIPIENTS = 5
const MAX_ADDRESS_LENGTH = 254
const MAX_LOCAL_LENGTH = 64
const MAX_LABEL_LENGTH = 63
const LOCAL_CHARACTERS = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/
const LABEL_CHARACTERS = /^[A-Za-z0-9-]+$/

export type RecipientProblem = 'invalid' | 'duplicate' | 'too-many'
export type RecipientList = { addresses: string[]; problems: RecipientProblem[] }

export function normalizeAddress(value: string): string {
  return value.trim().toLowerCase()
}

const isLabel = (label: string) =>
  label.length > 0 &&
  label.length <= MAX_LABEL_LENGTH &&
  LABEL_CHARACTERS.test(label) &&
  !label.startsWith('-') &&
  !label.endsWith('-')

export function isPlainAddress(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > MAX_ADDRESS_LENGTH) return false
  const parts = value.split('@')
  if (parts.length !== 2) return false
  const [local = '', domain = ''] = parts
  if (local.length === 0 || local.length > MAX_LOCAL_LENGTH) return false
  if (!LOCAL_CHARACTERS.test(local)) return false
  const labels = domain.split('.')
  return labels.length >= 2 && labels.every(isLabel)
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
