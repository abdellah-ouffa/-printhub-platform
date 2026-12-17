import { describe, expect, it } from 'vitest'
import { isPlainAddress, parseRecipientList } from '@/domains/notifications/addresses'
import { renderAlert, type AlertContent } from '@/domains/notifications/alertTemplate'
import { element, fragment, styleSheet, styleText, type Tag } from '@/domains/notifications/markup'

const ORIGIN = 'https://shop.example.test'

const hostile: AlertContent = {
  id: 7,
  reference: 'PH-20261216-"><svg onload=alert(1)>',
  kind: 'quote',
  receivedAt: '2026-12-16T10:00:00.000Z',
  name: '" onmouseover="alert(1)" x="</td></tr></table><script>alert(2)</script>',
  customerLocale: 'fr',
  service: "' style='background:url(javascript:alert(3))",
  category: '</style><style>*{display:none}</style>',
  quantity: 3,
  dimensions: '<a href="javascript:alert(4)">2 × 1 m</a> &amp; <!-- x -->',
  deadline: 'flexible',
  preferredDate: null,
  files: 1,
}

describe('escaping element builder', () => {
  it('escapes text and attribute values', () => {
    const markup = element('a', { href: 'https://x.test/?a=1&b="2"' }, "<b>bold</b> & 'q'")
    expect(markup.html).toBe(
      '<a href="https://x.test/?a=1&amp;b=&quot;2&quot;">&lt;b&gt;bold&lt;/b&gt; &amp; &#39;q&#39;</a>',
    )
  })

  it('refuses unknown tags, event handlers and malformed attribute names', () => {
    expect(() => element('script' as Tag, {})).toThrow('unsafe-tag')
    expect(() => element('a', { onclick: 'x' })).toThrow('unsafe-attribute')
    expect(() => element('a', { 'href x="y"': 'z' })).toThrow('unsafe-attribute')
    expect(() => element('img', {}, 'child')).toThrow('void-children')
  })

  it('refuses style values that could break out of a declaration', () => {
    for (const value of [
      'red;position:fixed',
      'url(javascript:x)',
      'expression(alert(1))',
      '}',
      'a\nb',
      '/* x */',
    ]) {
      expect(() => styleText({ color: value })).toThrow('unsafe-style')
    }
    expect(() => styleText({ 'color:red;x': 'blue' })).toThrow('unsafe-style')
    expect(() => styleSheet('</style><script>alert(1)</script>')).toThrow('unsafe-style-sheet')
    expect(styleText({ 'font-size': 0, color: '#fff' })).toBe('font-size:0;color:#fff')
  })

  it('does not re-escape nested markup', () => {
    const markup = fragment(element('span', {}, 'a&b'), 'c<d')
    expect(markup.html).toBe('<span>a&amp;b</span>\nc&lt;d')
  })
})

describe('hostile enquiry text in alerts', () => {
  it('never produces markup, handlers or style from customer text', () => {
    for (const locale of ['fr', 'en', 'ar'] as const) {
      const { html, text, subject } = renderAlert(hostile, locale, { origin: ORIGIN, logo: null })
      const tags = [...html.matchAll(/<([a-z0-9]+)[\s>]/gi)].map((match) =>
        (match[1] ?? '').toLowerCase(),
      )
      expect(new Set(tags)).toEqual(
        new Set([
          'html',
          'head',
          'meta',
          'title',
          'style',
          'body',
          'div',
          'table',
          'tr',
          'td',
          'span',
          'p',
          'h1',
          'a',
        ]),
      )
      const attributes = [...html.matchAll(/<[a-z0-9]+([^>]*)>/gi)].flatMap((match) =>
        [...(match[1] ?? '').matchAll(/\s([a-z-]+)="([^"]*)"/g)].map((pair) => ({
          name: pair[1] ?? '',
          value: pair[2] ?? '',
        })),
      )
      expect(new Set(attributes.map((attribute) => attribute.name))).toEqual(
        new Set([
          'lang',
          'dir',
          'charset',
          'name',
          'content',
          'class',
          'style',
          'role',
          'cellpadding',
          'cellspacing',
          'border',
          'width',
          'bgcolor',
          'align',
          'valign',
          'height',
          'href',
        ]),
      )
      expect(attributes.filter((attribute) => /javascript:|url\(/i.test(attribute.value))).toEqual(
        [],
      )
      expect(html.match(/<style>/g)).toHaveLength(1)
      expect(html.match(/<\/table>/g)).toHaveLength(html.match(/<table/g)?.length ?? -1)
      expect([...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1])).toEqual([
        `${ORIGIN}/admin/collections/quote-requests/7`,
      ])
      expect(subject).not.toMatch(/[\r\n]/)
      expect(text).toContain('" onmouseover="alert(1)"')
    }
  })
})

describe('recipient address parsing', () => {
  it('accepts plain addresses and refuses display names, routes and malformed domains', () => {
    expect(isPlainAddress('team.alerts+quotes@mail.example.test')).toBe(true)
    for (const value of [
      'a@b',
      '@example.test',
      'a@@example.test',
      'a@example..test',
      'a@-example.test',
      'a@example-.test',
      'a@exa_mple.test',
      'Team <a@example.test>',
      '"a b"@example.test',
      'a@example.test\r\nBcc: b@example.test',
      `${'a'.repeat(65)}@example.test`,
      `a@${'b'.repeat(64)}.test`,
      `a@${'b.'.repeat(130)}test`,
    ]) {
      expect(isPlainAddress(value), value).toBe(false)
    }
  })

  it('rejects hostile long inputs in linear time', () => {
    const inputs = [
      `${'a'.repeat(50_000)}@`,
      `a@${'a-'.repeat(25_000)}`,
      `a@${'a.'.repeat(25_000)}!`,
      `${'a@'.repeat(25_000)}`,
    ]
    const started = performance.now()
    for (const input of inputs) {
      expect(isPlainAddress(input)).toBe(false)
      expect(parseRecipientList(input).addresses).toEqual([])
    }
    expect(performance.now() - started).toBeLessThan(500)
  })
})
