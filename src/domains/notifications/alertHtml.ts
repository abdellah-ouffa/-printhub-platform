import { directionOf, type Locale } from '@/config/locales'
import { ALERT_COPY } from './alertCopy'
import { rowsOf, isolated, type AlertContent, type Row } from './alertRows'
import { COLORS, DARK_STYLES, FONT, SERIF, WORDMARK } from './alertStyles'
import { element, fragment, htmlDocument as documentOf, styleSheet, type Markup } from './markup'

const TABLE = { role: 'presentation', cellpadding: 0, cellspacing: 0, border: 0 }

function htmlRow(row: Row, align: string): Markup {
  const cell = {
    padding: '12px 0',
    'border-top': `1px solid ${COLORS.line}`,
    'text-align': align,
  }
  return element(
    'tr',
    {},
    element(
      'td',
      {
        class: 'ph-label ph-rule',
        valign: 'top',
        style: {
          ...cell,
          width: '38%',
          'font-size': '14px',
          'line-height': '20px',
          color: COLORS.muted,
        },
      },
      row.label,
    ),
    element(
      'td',
      {
        class: 'ph-value ph-rule',
        valign: 'top',
        style: {
          ...cell,
          'font-size': '15px',
          'line-height': '22px',
          'font-weight': 600,
          color: COLORS.ink,
        },
      },
      element(
        'span',
        { dir: row.isolate ?? undefined, style: { 'unicode-bidi': 'embed' } },
        isolated(row),
      ),
    ),
  )
}

function accentBar(): Markup {
  const stripe = (color: string) =>
    element(
      'td',
      {
        width: '25%',
        height: 4,
        style: { height: '4px', 'line-height': '4px', 'font-size': 0, background: color },
        bgcolor: color,
      },
      ' ',
    )
  return element(
    'table',
    { ...TABLE, width: '100%' },
    element('tr', {}, ...[COLORS.cyan, COLORS.magenta, COLORS.yellow, COLORS.ink].map(stripe)),
  )
}

function brandMark(logo: string | null): Markup {
  if (!logo) return element('span', { style: WORDMARK }, 'PrintHub')
  return element('img', {
    src: logo,
    width: 150,
    height: 50,
    alt: 'PrintHub',
    style: {
      display: 'block',
      border: 0,
      outline: 'none',
      width: '150px',
      height: '50px',
      ...WORDMARK,
    },
  })
}

const paragraph = (className: string, style: Record<string, string | number>, text: string) =>
  element('p', { class: className, style: { margin: 0, ...style } }, text)

function actionButton(link: string, label: string): Markup {
  return element(
    'table',
    { ...TABLE, class: 'ph-button', style: { margin: '28px 0 12px' } },
    element(
      'tr',
      {},
      element(
        'td',
        {
          bgcolor: COLORS.accent,
          style: { background: COLORS.accent, 'border-radius': '8px' },
        },
        element(
          'a',
          {
            href: link,
            style: {
              display: 'inline-block',
              'min-width': '220px',
              padding: '15px 28px',
              'font-size': '16px',
              'line-height': '20px',
              'font-weight': 700,
              color: '#ffffff',
              'text-decoration': 'none',
              'text-align': 'center',
              'border-radius': '8px',
            },
          },
          label,
        ),
      ),
    ),
  )
}

function card(
  content: AlertContent,
  locale: Locale,
  dir: string,
  align: string,
  link: string,
): Markup {
  const copy = ALERT_COPY[locale]
  const muted = { color: COLORS.muted }
  return element(
    'td',
    {
      class: 'ph-card',
      bgcolor: COLORS.card,
      style: {
        background: COLORS.card,
        padding: '32px',
        border: `1px solid ${COLORS.line}`,
        'border-top': 0,
        'text-align': align,
      },
    },
    paragraph(
      'ph-eyebrow',
      {
        margin: '0 0 8px',
        'font-size': '13px',
        'line-height': '18px',
        'font-weight': 700,
        'letter-spacing': '0.04em',
        color: COLORS.accent,
      },
      copy.eyebrow,
    ),
    element(
      'h1',
      {
        class: 'ph-heading',
        style: {
          margin: '0 0 12px',
          'font-family': SERIF,
          'font-size': '28px',
          'line-height': '34px',
          'font-weight': 700,
          color: COLORS.ink,
        },
      },
      copy.heading[content.kind],
    ),
    paragraph(
      'ph-text',
      { margin: '0 0 24px', 'font-size': '15px', 'line-height': '23px', ...muted },
      copy.intro,
    ),
    element(
      'table',
      { ...TABLE, width: '100%', dir },
      fragment(...rowsOf(content, locale, copy).map((row) => htmlRow(row, align))),
    ),
    actionButton(link, copy.action),
    paragraph(
      'ph-text',
      { margin: '0 0 8px', 'font-size': '13px', 'line-height': '19px', ...muted },
      copy.actionHint,
    ),
    element(
      'p',
      {
        class: 'ph-text',
        style: { margin: 0, 'font-size': '12px', 'line-height': '18px', ...muted },
      },
      `${copy.linkFallback} `,
      element(
        'span',
        { dir: 'ltr', style: { 'unicode-bidi': 'embed', 'word-break': 'break-all' } },
        link,
      ),
    ),
  )
}

export function htmlDocument(
  content: AlertContent,
  locale: Locale,
  rendered: { subject: string; preheader: string; link: string; logo: string | null },
): string {
  const copy = ALERT_COPY[locale]
  const dir = directionOf(locale)
  const align = dir === 'rtl' ? 'right' : 'left'
  const head = element(
    'head',
    {},
    fragment(
      element('meta', { charset: 'utf-8' }),
      element('meta', { name: 'viewport', content: 'width=device-width, initial-scale=1' }),
      element('meta', { name: 'color-scheme', content: 'light dark' }),
      element('meta', { name: 'supported-color-schemes', content: 'light dark' }),
      element('title', {}, rendered.subject),
      styleSheet(DARK_STYLES),
    ),
  )
  const preheader = element(
    'div',
    {
      style: {
        display: 'none',
        'max-height': 0,
        'max-width': 0,
        overflow: 'hidden',
        opacity: 0,
        'mso-hide': 'all',
      },
    },
    rendered.preheader,
  )
  const footer = element(
    'td',
    {
      class: 'ph-footer',
      style: {
        padding: '20px 4px 0',
        'font-size': '12px',
        'line-height': '18px',
        color: COLORS.muted,
        'text-align': align,
      },
    },
    copy.footer,
  )
  const inner = element(
    'table',
    { ...TABLE, width: '100%', style: { 'max-width': '600px', 'font-family': FONT }, dir },
    fragment(
      element(
        'tr',
        {},
        element(
          'td',
          {
            class: 'ph-brand',
            align,
            style: { padding: '16px 20px', background: COLORS.paper },
          },
          brandMark(rendered.logo),
        ),
      ),
      element('tr', {}, element('td', {}, accentBar())),
      element('tr', {}, card(content, locale, dir, align, rendered.link)),
      element('tr', {}, footer),
    ),
  )
  const outer = element(
    'table',
    {
      ...TABLE,
      class: 'ph-outer',
      width: '100%',
      bgcolor: COLORS.paper,
      style: { background: COLORS.paper },
    },
    element('tr', {}, element('td', { align: 'center', style: { padding: '32px 12px' } }, inner)),
  )
  const body = element(
    'body',
    { class: 'ph-body', dir, style: { margin: 0, padding: 0, background: COLORS.paper } },
    fragment(preheader, outer),
  )
  return documentOf(element('html', { lang: locale, dir }, fragment(head, body)))
}
