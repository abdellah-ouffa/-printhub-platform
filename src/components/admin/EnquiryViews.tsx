import Link from 'next/link'
import type { BeforeListTableServerProps } from 'payload'
import { KIND_LABELS, STORED_KINDS, type StoredKind } from '@/domains/enquiries/enquiryKinds'

type Language = 'fr' | 'ar' | 'en'
type View = StoredKind | 'all'

const TEXT: Record<Language, { all: string; views: string }> = {
  fr: { all: 'Toutes les demandes', views: 'Vues des demandes' },
  ar: { all: 'كل الطلبات', views: 'عرض الطلبات' },
  en: { all: 'All enquiries', views: 'Enquiry views' },
}

function languageOf(value: string | undefined): Language {
  return value === 'ar' || value === 'en' ? value : 'fr'
}

function selectedView(searchParams: BeforeListTableServerProps['searchParams']): View {
  const where = searchParams?.where
  const nested =
    where && typeof where === 'object' && 'kind' in where
      ? (where.kind as { equals?: unknown } | undefined)?.equals
      : undefined
  const kind = searchParams?.['where[kind][equals]'] ?? nested
  return STORED_KINDS.find((value) => value === kind) ?? 'all'
}

export async function EnquiryViews({
  collectionConfig,
  i18n,
  payload,
  searchParams,
  user,
}: BeforeListTableServerProps) {
  const language = languageOf(i18n.language)
  const base = `${payload.config.routes.admin}/collections/${collectionConfig.slug}`
  const counts = await Promise.all(
    STORED_KINDS.map(async (kind) => {
      const { totalDocs } = await payload.count({
        collection: 'quote-requests',
        where: { kind: { equals: kind } },
        overrideAccess: false,
        user,
      })
      return totalDocs
    }),
  )
  const views: { view: View; label: string; href: string; count: number }[] = [
    {
      view: 'all',
      label: TEXT[language].all,
      href: base,
      count: counts.reduce((sum, count) => sum + count, 0),
    },
    ...STORED_KINDS.map((kind, index) => ({
      view: kind,
      label: KIND_LABELS[kind][language],
      href: `${base}?where[kind][equals]=${kind}`,
      count: counts[index] ?? 0,
    })),
  ]
  const current = selectedView(searchParams)
  return (
    <nav className="printhub-enquiry-views" aria-label={TEXT[language].views}>
      {views.map(({ view, label, href, count }) => (
        <Link
          key={view}
          href={href}
          className={`printhub-enquiry-view printhub-enquiry-view--${view}`}
          aria-current={view === current ? 'page' : undefined}
        >
          <span>{label}</span>
          <span className="printhub-enquiry-view__count">{count}</span>
        </Link>
      ))}
    </nav>
  )
}
