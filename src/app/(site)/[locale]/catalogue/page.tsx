import type { Metadata } from 'next'
import { CategoryCardLink } from '@/components/catalog/CategoryCardLink'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { SiteShell } from '@/components/layout/SiteShell'
import { pathsForSection, sitePath } from '@/config/routes'
import { listCategories } from '@/domains/catalog/queries'
import { messagesFor } from '@/messages'
import { requireLocale, type LocaleParams } from '../pageLocale'
import { pageMetadata } from '../pageMetadata'

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  return pageMetadata({
    locale,
    paths: pathsForSection('catalogue'),
    ...messagesFor(locale).seo.catalogue,
  })
}

export default async function CataloguePage({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale)
  const { common, nav, catalogue } = messagesFor(locale)
  const categories = await listCategories(locale)
  return (
    <SiteShell locale={locale} paths={pathsForSection('catalogue')}>
      <main id="content" className="catalogue">
        <div className="wrap">
          <Breadcrumb
            label={common.breadcrumb}
            crumbs={[{ label: common.home, href: sitePath(locale) }, { label: nav.catalogue }]}
          />
          <div className="catalogue__head">
            <p className="caps">{nav.catalogue}</p>
            <h1>{catalogue.title}</h1>
            <p>{catalogue.intro}</p>
          </div>
          {categories.length === 0 && <p className="empty-state">{catalogue.empty}</p>}
          <ul className="cat-list" role="list">
            {categories.map((category, index) => (
              <li key={category.id} className="cat-list__item">
                <CategoryCardLink
                  category={category}
                  locale={locale}
                  sizes="(max-width: 760px) calc(100vw - 40px), 30vw"
                  description={category.summary}
                  headingLevel="h2"
                  priority={index < 3}
                />
              </li>
            ))}
          </ul>
        </div>
      </main>
    </SiteShell>
  )
}
