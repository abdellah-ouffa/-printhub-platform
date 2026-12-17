import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ProductChoice } from '@/components/enquiries/ProductChoice'
import type { QuoteOption } from '@/components/enquiries/useQuoteSelection'
import { messagesFor } from '@/messages'

const text = messagesFor('fr').quote

const flyers: QuoteOption = {
  id: 7,
  title: 'Flyers',
  serviceId: 3,
  thumbnail: null,
  presentations: [{ id: 41, label: 'Flyer kraft', thumbnail: '/media/flyer-kraft-thumb.webp' }],
}

const radios = (markup: string) =>
  [...markup.matchAll(/<input[^>]*type="radio"[^>]*>/g)].map(([tag]) => ({
    value: /value="([^"]*)"/.exec(tag)?.[1],
    checked: tag.includes('checked=""'),
  }))

function render(overrides: Partial<Parameters<typeof ProductChoice>[0]> = {}): string {
  return renderToStaticMarkup(
    createElement(ProductChoice, {
      text,
      products: [flyers],
      hasCatalogue: true,
      category: undefined,
      image: undefined,
      onChoose: () => {},
      onRemoveImage: () => {},
      error: null,
      ...overrides,
    }),
  )
}

describe('quote product cards', () => {
  it('shows nothing but an empty visual field when the catalogue is empty', () => {
    expect(render({ products: [], hasCatalogue: false })).toBe(
      '<input type="hidden" name="image" value=""/>',
    )
  })

  it('explains that a project type has no products and sends no product', () => {
    const markup = render({ products: [] })
    expect(markup).toContain(text.noProductForService)
    expect(markup).toContain('<input type="hidden" name="category" value=""/>')
    expect(markup).not.toContain('type="radio"')
  })

  it('keeps a product without an image readable and starts with no product chosen', () => {
    const markup = render()
    expect(markup).toContain('Flyers')
    expect(markup).not.toContain('<img')
    expect(radios(markup)).toEqual([
      { value: '', checked: true },
      { value: '7', checked: false },
    ])
  })

  it('shows a chosen visual with its thumbnail and a way to remove it', () => {
    const markup = render({ category: flyers, image: flyers.presentations[0] })
    expect(markup).toContain('src="/media/flyer-kraft-thumb.webp"')
    expect(markup).toContain('name="image" value="41"')
    expect(markup).toContain(text.removeImage)
    expect(radios(markup)).toEqual([
      { value: '', checked: false },
      { value: '7', checked: true },
    ])
  })
})
