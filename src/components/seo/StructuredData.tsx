import type { JsonLd } from '@/domains/seo/structuredData'

const ESCAPES: Record<string, string> = { '<': '\u003c', '>': '\u003e', '&': '\u0026' }

export function StructuredData({ data }: { data: JsonLd | JsonLd[] }) {
  const json = JSON.stringify(data).replace(/[<>&]/g, (character) => ESCAPES[character] ?? '')
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
}
