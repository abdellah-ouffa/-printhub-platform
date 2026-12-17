import type { CollectionConfig, Field, GlobalConfig } from 'payload'
import { describe, expect, it } from 'vitest'
import { ADMIN_GROUPS, ADMIN_TRANSLATIONS, translatedText } from '@/config/adminLabels'
import { LOCALES } from '@/config/locales'
import { Announcements } from '@/domains/campaigns/Announcements'
import { Campaigns } from '@/domains/campaigns/Campaigns'
import { Categories } from '@/domains/catalog/Categories'
import { Services } from '@/domains/catalog/Services'
import { ClientReferences } from '@/domains/clients/ClientReferences'
import { NewsletterSubscribers } from '@/domains/community/NewsletterSubscribers'
import { Reviews } from '@/domains/community/Reviews'
import { Articles } from '@/domains/content/Articles'
import { BusinessSettings } from '@/domains/content/BusinessSettings'
import { Homepage } from '@/domains/content/Homepage'
import { Customers } from '@/domains/customers/Customers'
import { EnquiryArtwork } from '@/domains/enquiries/EnquiryArtwork'
import { QuoteRequests } from '@/domains/enquiries/QuoteRequests'
import { validPreferredDate, validQuantity } from '@/domains/enquiries/staffValidation'
import { Users } from '@/domains/identity/Users'
import { Media } from '@/domains/media/Media'
import { ProductFamilies } from '@/domains/navigation/ProductFamilies'
import { NotificationSettings } from '@/domains/notifications/NotificationSettings'
import { Offers } from '@/domains/offers/Offers'
import { WORKSPACE_COPY } from '@/components/admin/enquiry/copy'
import { NOTIFICATION_COPY } from '@/components/admin/enquiry/notificationCopy'

const COLLECTIONS: CollectionConfig[] = [
  Announcements,
  Campaigns,
  Categories,
  Services,
  ClientReferences,
  NewsletterSubscribers,
  Reviews,
  Articles,
  Customers,
  EnquiryArtwork,
  QuoteRequests,
  Users,
  Media,
  ProductFamilies,
  Offers,
]
const GLOBALS: GlobalConfig[] = [BusinessSettings, Homepage, NotificationSettings]

function expectTranslated(value: unknown, where: string) {
  expect(value, where).toBeTypeOf('object')
  const record = value as Record<string, unknown>
  expect(Object.keys(record).sort(), where).toEqual([...LOCALES].sort())
  for (const locale of LOCALES) {
    expect(record[locale], `${where} ${locale}`).toMatch(/\S/)
  }
}

function namedFields(fields: Field[]): Field[] {
  return fields.flatMap((field) =>
    'fields' in field && (field.type === 'row' || field.type === 'collapsible')
      ? namedFields(field.fields)
      : [field],
  )
}

function keysOf(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, entry]) =>
    entry && typeof entry === 'object' ? keysOf(entry, `${prefix}${key}.`) : [`${prefix}${key}`],
  )
}

describe('admin navigation labels', () => {
  it('translate every visible collection and its group into French, Arabic and English', () => {
    for (const collection of COLLECTIONS) {
      if (collection.admin?.hidden === true) continue
      expectTranslated(collection.labels?.singular, `${collection.slug} singular`)
      expectTranslated(collection.labels?.plural, `${collection.slug} plural`)
      expectTranslated(collection.admin?.group, `${collection.slug} group`)
    }
    for (const global of GLOBALS) {
      expectTranslated(global.label, `${global.slug} label`)
      expectTranslated(global.admin?.group, `${global.slug} group`)
    }
  })

  it('keeps group names distinct in each language', () => {
    for (const locale of LOCALES) {
      const names = Object.values(ADMIN_GROUPS).map((group) => group[locale])
      expect(new Set(names).size, locale).toBe(names.length)
    }
  })

  it('names the content selector as content language and the account setting as interface language', () => {
    expect(ADMIN_TRANSLATIONS.fr.general).toEqual({
      locale: 'Langue du contenu',
      language: 'Langue de l’interface',
    })
    expect(ADMIN_TRANSLATIONS.en.general).toEqual({
      locale: 'Content language',
      language: 'Interface language',
    })
    expect(ADMIN_TRANSLATIONS.ar.general).toEqual({
      locale: 'لغة المحتوى',
      language: 'لغة الواجهة',
    })
  })
})

describe('enquiry and alert screens', () => {
  it('translate every visible field label and option of requests, files and alert settings', () => {
    for (const config of [QuoteRequests, EnquiryArtwork, NotificationSettings]) {
      for (const field of namedFields(config.fields)) {
        if (
          !('name' in field) ||
          (field.admin as { hidden?: boolean } | undefined)?.hidden === true
        )
          continue
        expectTranslated('label' in field ? field.label : undefined, `${config.slug}.${field.name}`)
        if ('options' in field) {
          for (const option of field.options) {
            expect(typeof option, `${config.slug}.${field.name} option`).toBe('object')
            const label = typeof option === 'object' ? option.label : null
            if (field.name === 'locale') {
              expect(label).toMatch(/\S/)
            } else {
              expectTranslated(label, `${config.slug}.${field.name} option`)
            }
          }
        }
      }
    }
  })

  it('explain invalid quantities and dates in the staff member’s interface language', () => {
    const req = (language: string) => ({ req: { i18n: { language } } })
    expect(validQuantity(0, req('en'))).toBe('Enter a positive whole quantity.')
    expect(validQuantity(0, req('fr'))).toBe('Indiquez une quantité entière positive.')
    expect(validQuantity(0, req('ar'))).toBe('أدخلوا كمية بعدد صحيح موجب.')
    expect(validPreferredDate('2027-02-30', req('en'))).toBe(
      'Enter a real date in the YYYY-MM-DD format.',
    )
    expect(validQuantity(3, req('en'))).toBe(true)
    expect(validPreferredDate('2027-02-28', req('ar'))).toBe(true)
  })

  it('offer the same workspace and alert copy keys in every language', () => {
    for (const source of [WORKSPACE_COPY, NOTIFICATION_COPY]) {
      const reference = keysOf(source.fr).sort()
      for (const locale of LOCALES) {
        expect(keysOf(source[locale]).sort(), locale).toEqual(reference)
      }
    }
  })

  it('falls back to French for an unknown interface language', () => {
    expect(translatedText(ADMIN_GROUPS.requests, 'de')).toBe('Demandes')
    expect(translatedText(ADMIN_GROUPS.requests, 'ar')).toBe('الطلبات')
  })
})
