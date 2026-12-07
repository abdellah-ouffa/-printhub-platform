import type { Article } from '@/payload-types'

type RichTextState = NonNullable<Article['body']>

const BLOCK = { direction: null, format: '' as const, indent: 0, version: 1 }

export function paragraphs(...texts: string[]): RichTextState {
  return {
    root: {
      ...BLOCK,
      type: 'root',
      children: texts.map((text) => ({
        ...BLOCK,
        type: 'paragraph',
        textFormat: 0,
        children: [
          { type: 'text', text, detail: 0, format: 0, mode: 'normal', style: '', version: 1 },
        ],
      })),
    },
  }
}
