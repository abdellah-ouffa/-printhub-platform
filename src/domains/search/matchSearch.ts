export type SearchKind = 'product' | 'category' | 'service' | 'article'

export type SearchEntry = {
  id: string
  kind: SearchKind
  label: string
  context: string
  href: string
  thumbnail: string | null
}

const ARABIC_MARKS = /[ً-ٰٟـ]/g
const LATIN_MARKS = /[̀-ͯ]/g

export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(LATIN_MARKS, '')
    .replace(ARABIC_MARKS, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function wordStarts(text: string, query: string): boolean {
  return text.split(' ').some((word) => word.startsWith(query))
}

function score(entry: SearchEntry, words: string[]): number {
  const label = normalizeSearch(entry.label)
  const context = normalizeSearch(entry.context)
  let total = 0
  for (const word of words) {
    if (label.startsWith(word)) total += 6
    else if (wordStarts(label, word)) total += 4
    else if (label.includes(word)) total += 2
    else if (wordStarts(context, word)) total += 1
    else if (context.includes(word)) total += 0.5
    else return 0
  }
  return total
}

export function matchSearch(entries: SearchEntry[], query: string, limit = 8): SearchEntry[] {
  const words = normalizeSearch(query).split(' ').filter(Boolean)
  if (words.length === 0) return []
  return entries
    .map((entry, index) => ({ entry, index, points: score(entry, words) }))
    .filter(({ points }) => points > 0)
    .sort((a, b) => b.points - a.points || a.index - b.index)
    .slice(0, limit)
    .map(({ entry }) => entry)
}
