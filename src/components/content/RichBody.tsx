import { RichText } from '@payloadcms/richtext-lexical/react'
import type { Article } from '@/payload-types'

export function RichBody({ body }: { body: Article['body'] }) {
  if (!body) return null
  return <RichText className="rich-text" data={body} />
}
