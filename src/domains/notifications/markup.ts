const TAGS = [
  'a',
  'body',
  'div',
  'h1',
  'head',
  'html',
  'img',
  'meta',
  'p',
  'span',
  'style',
  'table',
  'td',
  'title',
  'tr',
] as const
const VOID_TAGS = new Set<Tag>(['img', 'meta'])
const ATTRIBUTE_NAME = /^[a-z][a-z-]*$/
const STYLE_PROPERTY = /^-?[a-z][a-z-]*$/
const UNSAFE_STYLE_VALUE = /[;{}<>\\\r\n]|\/\*|url\(|expression\(/i

export type Tag = (typeof TAGS)[number]
export type Style = Record<string, string | number>
export type Attributes = Record<string, string | number | Style | null | undefined>
export type Child = Markup | string | null | undefined | false
export type Markup = { readonly kind: 'markup'; readonly html: string }

const TEXT_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export const escapeText = (value: string) =>
  value.replace(/[&<>"']/g, (character) => TEXT_ENTITIES[character] ?? character)

export function styleText(style: Style): string {
  return Object.entries(style)
    .map(([property, value]) => {
      const text = String(value)
      if (!STYLE_PROPERTY.test(property) || UNSAFE_STYLE_VALUE.test(text)) {
        throw new Error('unsafe-style')
      }
      return [property, text].join(':')
    })
    .join(';')
}

function attributeText(attributes: Attributes): string {
  return Object.entries(attributes)
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([name, value]) => {
      if (!ATTRIBUTE_NAME.test(name) || name.startsWith('on')) throw new Error('unsafe-attribute')
      const text = typeof value === 'object' ? styleText(value as Style) : String(value)
      return [' ', name, '="', escapeText(text), '"'].join('')
    })
    .join('')
}

function childText(child: Child): string {
  if (child === null || child === undefined || child === false) return ''
  return typeof child === 'string' ? escapeText(child) : child.html
}

export function element(tag: Tag, attributes: Attributes, ...children: Child[]): Markup {
  if (!(TAGS as readonly string[]).includes(tag)) throw new Error('unsafe-tag')
  const open = ['<', tag, attributeText(attributes), '>'].join('')
  if (VOID_TAGS.has(tag)) {
    if (children.length) throw new Error('void-children')
    return { kind: 'markup', html: open }
  }
  return { kind: 'markup', html: [open, ...children.map(childText), '</', tag, '>'].join('') }
}

export function fragment(...children: Child[]): Markup {
  return { kind: 'markup', html: children.map(childText).join('\n') }
}

export function styleSheet(css: string): Markup {
  if (/[<>]/.test(css)) throw new Error('unsafe-style-sheet')
  return { kind: 'markup', html: ['<style>', css, '</style>'].join('') }
}

export function htmlDocument(root: Markup): string {
  return ['<!DOCTYPE html>', root.html].join('\n')
}
