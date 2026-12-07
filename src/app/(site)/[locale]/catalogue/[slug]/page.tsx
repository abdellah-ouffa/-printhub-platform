import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { CategoryCardLink } from '@/components/catalog/CategoryCardLink'
import { CategoryExplorer } from '@/components/catalog/CategoryExplorer'
import { RichBody } from '@/components/content/RichBody'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { SiteShell } from '@/components/layout/SiteShell'
import { pathsForSlugs, sitePath } from '@/config/routes'
import { getCategory, listCategories } from '@/domains/catalog/queries'
import { messagesFor } from '@/messages'
import { fill } from '@/messages/fill'
import { readSlugParams, type SlugParams } from '../../pageLocale'
import { pageMetadata } from '../../pageMetadata'

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { locale, slug } = await readSlugParams(params)
  const category = await getCategory(locale, slug)
  if (!category) return {}
  const { seo } = messagesFor(locale)
  return pageMetadata({
    locale,
    paths: pathsForSlugs('catalogue', category.slugs),
    title: fill(seo.categoryTitle, { name: category.title }),
    description: `${category.summary} ${seo.detailSuffix}`,
    image: category.cover,
  })
}

export default async function CategoryPage({ params }: SlugParams) {
  const { locale, slug } = await readSlugParams(params)
  const [category, categories] = await Promise.all([
    getCategory(locale, slug),
    listCategories(locale),
  ])
  if (!category) notFound()
  const { common, nav, gallery, catalogue } = messagesFor(locale)
  const others = categories.filter((entry) => entry.id !== category.id)
  return (
    <SiteShell locale={locale} paths={pathsForSlugs('catalogue', category.slugs)}>
      <main id="content" className="collection">
        <div className="wrap">
          <Breadcrumb
            label={common.breadcrumb}
            crumbs={[
              { label: common.home, href: sitePath(locale) },
              { label: nav.catalogue, href: sitePath(locale, 'catalogue') },
              { label: category.title },
            ]}
          />
          <CategoryExplorer
            title={category.title}
            items={category.gallery}
            categoryId={category.id}
            quotePath={sitePath(locale, 'quote')}
            text={{ common, gallery, catalogue }}
            heading={
              <>
                <p className="caps">{nav.catalogue}</p>
                <h1>{category.title}</h1>
                <p className="collection__lead">{category.summary}</p>
                <RichBody body={category.body} />
              </>
            }
            footnote={<p className="collection__disclaimer">{catalogue.disclaimer}</p>}
          />
          {others.length > 0 && (
            <section className="others" aria-labelledby="others-title">
              <h2 id="others-title">{catalogue.others}</h2>
              <ul className="others__list" role="list">
                {others.map((entry) => (
                  <li key={entry.id}>
                    <CategoryCardLink
                      category={entry}
                      locale={locale}
                      sizes="(max-width: 760px) 44vw, 14vw"
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>
    </SiteShell>
  )
}
