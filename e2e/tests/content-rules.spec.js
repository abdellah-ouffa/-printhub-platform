import { readFileSync } from 'node:fs'
import path from 'node:path'
import { expect, test } from '@playwright/test'
import { firstMediaId, staffApi, uniqueName, visitorApi } from '../support/staff.js'
import { resetProtection } from '../support/forms.js'

test.beforeEach(() => resetProtection())

const HOUR = 60 * 60 * 1000
const IMAGE = path.resolve(import.meta.dirname, '../../demo-content/images/flyers-tabletop.webp')

async function homepage(visitor, locale = 'fr') {
  return (await visitor.get(`/${locale}`)).text()
}

async function campaignLink(visitor, title, locale = 'fr') {
  const html = await homepage(visitor, locale)
  const start = html.indexOf(title)
  if (start < 0) return null
  return html.slice(start).match(/campaign__cta" href="([^"]+)"/)?.[1] ?? null
}

test('visitors cannot read or write through the content API', async () => {
  const visitor = await visitorApi()
  for (const collection of [
    'categories',
    'articles',
    'campaigns',
    'client-references',
    'users',
    'quote-requests',
    'enquiry-artwork',
    'newsletter-subscribers',
    'media',
  ]) {
    expect((await visitor.get(`/api/${collection}`)).status(), collection).toBe(403)
    expect((await visitor.post(`/api/${collection}`, { data: {} })).status(), collection).toBe(403)
  }
  expect((await visitor.get('/api/globals/homepage')).status()).toBe(403)
  expect((await visitor.get('/preview?collection=homepage')).status()).toBe(403)
})

test('each staff role only reaches its own work', async () => {
  const [editor, sales] = await Promise.all([staffApi('editor'), staffApi('sales')])
  expect((await editor.get('/api/quote-requests')).status()).toBe(403)
  expect((await sales.get('/api/quote-requests')).status()).toBe(200)
  expect((await sales.post('/api/articles', { data: { title: 'x' } })).status()).toBe(403)
  expect((await editor.post('/api/users', { data: {} })).status()).toBe(403)
  const { user } = await (await editor.get('/api/users/me')).json()
  await editor.patch(`/api/users/${user.id}`, { data: { role: 'admin' } })
  expect((await (await editor.get('/api/users/me')).json()).user.role).toBe('editor')
})

test('an article gets its own pages in three languages and disappears when unpublished', async () => {
  const [editor, admin, visitor] = await Promise.all([
    staffApi('editor'),
    staffApi('admin'),
    visitorApi(),
  ])
  const translations = {
    fr: uniqueName('Nouvelle presse'),
    ar: uniqueName('مطبعة جديدة'),
    en: uniqueName('New press'),
  }
  const created = await editor.post('/api/articles?locale=fr', {
    data: {
      title: translations.fr,
      excerpt: 'Essai',
      publishedAt: new Date(Date.now() - 60_000).toISOString(),
      _status: 'published',
    },
  })
  expect(created.status()).toBe(201)
  const { doc } = await created.json()
  for (const locale of ['ar', 'en']) {
    const saved = await editor.patch(`/api/articles/${doc.id}?locale=${locale}`, {
      data: { title: translations[locale], excerpt: 'Essai', _status: 'published' },
    })
    expect(saved.ok()).toBe(true)
  }
  const { slug } = await (await editor.get(`/api/articles/${doc.id}?locale=all`)).json()
  for (const locale of ['fr', 'ar', 'en']) {
    const response = await visitor.get(`/${locale}/news/${encodeURIComponent(slug[locale])}`)
    expect(response.status(), locale).toBe(200)
    const html = await response.text()
    expect(html).toContain(translations[locale])
    expect(html).toContain(`href="/ar/news/${encodeURIComponent(slug.ar)}"`)
  }
  const unpublished = await editor.patch(`/api/articles/${doc.id}?unpublishAllLocales=true`, {
    data: { _status: 'draft' },
  })
  expect(unpublished.ok()).toBe(true)
  expect((await visitor.get(`/fr/news/${slug.fr}`)).status()).toBe(404)
  expect((await admin.delete(`/api/articles/${doc.id}`)).ok()).toBe(true)
})

test('a missing translation is not published as a French copy', async () => {
  const [editor, admin, visitor] = await Promise.all([
    staffApi('editor'),
    staffApi('admin'),
    visitorApi(),
  ])
  const title = uniqueName('Uniquement français')
  const { doc } = await (
    await editor.post('/api/articles?locale=fr', {
      data: {
        title,
        excerpt: 'Essai',
        publishedAt: new Date(Date.now() - 60_000).toISOString(),
        _status: 'published',
      },
    })
  ).json()
  expect(await (await visitor.get('/fr/news')).text()).toContain(title)
  expect(await (await visitor.get('/ar/news')).text()).not.toContain(title)
  await admin.delete(`/api/articles/${doc.id}`)
})

test('campaigns follow their schedule without a rebuild', async () => {
  const [editor, admin, visitor] = await Promise.all([
    staffApi('editor'),
    staffApi('admin'),
    visitorApi(),
  ])
  const title = uniqueName('Campagne planifiée')
  const create = await editor.post('/api/campaigns?locale=fr', {
    data: {
      title,
      type: 'collection',
      shortLabel: 'Essai',
      description: 'Essai',
      ctaLabel: 'Voir',
      destination: { kind: 'quote' },
      image: await firstMediaId(editor),
      startsAt: new Date(Date.now() + HOUR).toISOString(),
      startsAt_tz: 'Africa/Casablanca',
      _status: 'published',
    },
  })
  expect(create.status()).toBe(201)
  const { doc } = await create.json()
  expect(await homepage(visitor)).not.toContain(title)

  const soon = new Date(Date.now() + 4000).toISOString()
  await editor.patch(`/api/campaigns/${doc.id}?locale=fr`, {
    data: { startsAt: soon, _status: 'published' },
  })
  expect(await homepage(visitor)).not.toContain(title)
  await expect
    .poll(() => homepage(visitor).then((html) => html.includes(title)), { timeout: 12_000 })
    .toBe(true)

  await editor.patch(`/api/campaigns/${doc.id}?locale=fr`, {
    data: {
      startsAt: new Date(Date.now() - 2 * HOUR).toISOString(),
      endsAt: new Date(Date.now() - HOUR).toISOString(),
      _status: 'published',
    },
  })
  expect(await homepage(visitor)).not.toContain(title)
  await admin.delete(`/api/campaigns/${doc.id}`)
})

test('a promotion needs approved conditions and a client needs approval', async () => {
  const editor = await staffApi('editor')
  const media = await firstMediaId(editor)
  const promotion = await editor.post('/api/campaigns?locale=fr', {
    data: {
      title: 'Promo',
      type: 'promotion',
      shortLabel: 'Promo',
      description: 'x',
      ctaLabel: 'x',
      destination: { kind: 'quote' },
      image: media,
      _status: 'published',
    },
  })
  expect(promotion.status()).toBe(400)
  const client = await editor.post('/api/client-references?locale=fr', {
    data: { companyName: 'Essai', accessibleLabel: 'Essai', logo: media, _status: 'published' },
  })
  expect(client.status()).toBe(400)
})

test('campaign links wait for their article and its translation', async () => {
  const [editor, admin, visitor] = await Promise.all([
    staffApi('editor'),
    staffApi('admin'),
    visitorApi(),
  ])
  const article = await editor.post('/api/articles?locale=fr', {
    data: {
      title: uniqueName('Article à venir'),
      excerpt: 'Essai',
      publishedAt: new Date(Date.now() + 24 * HOUR).toISOString(),
      _status: 'published',
    },
  })
  expect(article.status()).toBe(201)
  const { doc: news } = await article.json()
  const link = `/fr/news/${encodeURIComponent(news.slug)}`
  const titles = { fr: uniqueName('Campagne liée'), en: uniqueName('Linked campaign') }
  const copy = { shortLabel: 'Essai', description: 'Essai', ctaLabel: 'Voir' }
  const created = await editor.post('/api/campaigns?locale=fr', {
    data: {
      ...copy,
      title: titles.fr,
      type: 'collection',
      destination: { kind: 'page', page: { relationTo: 'articles', value: news.id } },
      image: await firstMediaId(editor),
      _status: 'published',
    },
  })
  expect(created.status()).toBe(201)
  const { doc: campaign } = await created.json()
  await editor.patch(`/api/campaigns/${campaign.id}?locale=en`, {
    data: { ...copy, title: titles.en, _status: 'published' },
  })

  expect(await campaignLink(visitor, titles.fr)).toBe('/fr/quote')

  await editor.patch(`/api/articles/${news.id}?locale=fr`, {
    data: { publishedAt: new Date(Date.now() - HOUR).toISOString(), _status: 'published' },
  })
  await expect.poll(() => campaignLink(visitor, titles.fr)).toBe(link)
  expect(await campaignLink(visitor, titles.en, 'en')).toBe('/en/quote')

  await editor.patch(`/api/articles/${news.id}?unpublishAllLocales=true`, {
    data: { _status: 'draft' },
  })
  await expect.poll(() => campaignLink(visitor, titles.fr)).toBe('/fr/quote')
  await admin.delete(`/api/campaigns/${campaign.id}`)
  await admin.delete(`/api/articles/${news.id}`)
})

test('offer prices and conditions need approval before they are shown', async () => {
  const [editor, admin, visitor] = await Promise.all([
    staffApi('editor'),
    staffApi('admin'),
    visitorApi(),
  ])
  const conditions = uniqueName('Hors frais de pose')
  const offer = {
    title: uniqueName('Offre'),
    badge: '−20 %',
    price: 'Dès 399 DH',
    conditions,
    image: await firstMediaId(editor),
    _status: 'published',
  }
  const refused = await editor.post('/api/offers?locale=fr', { data: offer })
  expect(refused.status()).toBe(400)
  expect(await homepage(visitor)).not.toContain(conditions)

  const approved = await editor.post('/api/offers?locale=fr', {
    data: { ...offer, claimsApproved: true },
  })
  expect(approved.status()).toBe(201)
  const { doc } = await approved.json()
  await expect.poll(() => homepage(visitor).then((html) => html.includes(conditions))).toBe(true)
  await admin.delete(`/api/offers/${doc.id}`)
  expect(await homepage(visitor)).not.toContain(conditions)
})

test('staff can reorder and hide homepage sections and update contact details', async () => {
  const [editor, visitor] = await Promise.all([staffApi('editor'), visitorApi()])
  const original = await (await editor.get('/api/globals/homepage?locale=fr&depth=0')).json()
  const changed = original.sections
    .map((row) => (row.section === 'clients' ? { ...row, enabled: false } : row))
    .reverse()
  await editor.post('/api/globals/homepage?locale=fr', {
    data: { sections: changed, _status: 'published' },
  })
  const html = await homepage(visitor)
  expect(html).not.toContain('id="clients"')
  expect(html.indexOf('id="contact"')).toBeLessThan(html.indexOf('id="campaigns"'))
  await editor.post('/api/globals/homepage?locale=fr', {
    data: { sections: original.sections, _status: 'published' },
  })
  expect(await homepage(visitor)).toContain('id="clients"')

  const hours = uniqueName('Essai horaires')
  await editor.post('/api/globals/business-settings?locale=fr', { data: { openingHours: hours } })
  expect(await (await visitor.get('/fr/contact')).text()).toContain(hours)
  await editor.post('/api/globals/business-settings?locale=fr', { data: { openingHours: '' } })
})

test('image uploads are checked by content', async () => {
  const [editor, admin, visitor] = await Promise.all([
    staffApi('editor'),
    staffApi('admin'),
    visitorApi(),
  ])
  const upload = (name, mimeType, buffer) =>
    editor.post('/api/media?locale=fr', {
      multipart: { file: { name, mimeType, buffer }, _payload: JSON.stringify({ alt: 'Essai' }) },
    })
  expect(
    (await upload('fake.png', 'image/png', Buffer.from('<script>alert(1)</script>'))).status(),
  ).toBe(400)
  expect(
    (
      await upload(
        'logo.svg',
        'image/svg+xml',
        Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'),
      )
    ).status(),
  ).toBe(400)
  const accepted = await upload('essai.webp', 'image/webp', readFileSync(IMAGE))
  expect(accepted.status()).toBe(201)
  const { doc } = await accepted.json()
  expect((await visitor.get(doc.url)).status()).toBe(200)
  expect((await admin.delete(`/api/media/${doc.id}`)).ok()).toBe(true)
})
