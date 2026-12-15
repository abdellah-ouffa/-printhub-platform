import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CategoryCardLink } from '@/components/catalog/CategoryCardLink'
import { RichBody } from '@/components/content/RichBody'
import { Icon } from '@/components/Icon'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { SiteShell } from '@/components/layout/SiteShell'
import { Picture } from '@/components/Picture'
import { pathsForSlugs, sitePath } from '@/config/routes'
import { getService, listCategories } from '@/domains/catalog/queries'
import { listServiceEntries } from '@/domains/catalog/serviceEntries'
import { messagesFor } from '@/messages'
import { fill } from '@/messages/fill'
import { readSlugParams, type SlugParams } from '../../pageLocale'
import { pageMetadata } from '../../pageMetadata'
import { StructuredData } from '@/components/seo/StructuredData'
import { serviceData } from '@/domains/seo/structuredData'

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { locale, slug } = await readSlugParams(params)
  const service = await getService(locale, slug)
  if (!service) return {}
  const { seo } = messagesFor(locale)
  return pageMetadata({
    locale,
    paths: pathsForSlugs('services', service.slugs),
    title: fill(seo.serviceTitle, { name: service.title }),
    description: `${service.summary} ${seo.detailSuffix}`,
    image: service.image,
  })
}

export default async function ServicePage({ params }: SlugParams) {
  const { locale, slug } = await readSlugParams(params)
  const [service, categories, entries] = await Promise.all([
    getService(locale, slug),
    listCategories(locale),
    listServiceEntries(locale),
  ])
  if (!service) notFound()
  const { common, nav, services: text } = messagesFor(locale)
  const related = categories.filter((category) => category.serviceId === service.id)
  const chips = entries.find(({ id }) => id === service.id)?.chips ?? []
  return (
    <SiteShell locale={locale} paths={pathsForSlugs('services', service.slugs)}>
      <main id="content" className="editorial">
        <StructuredData
          data={serviceData(locale, {
            name: service.title,
            description: service.summary,
            path: sitePath(locale, 'services', service.slug),
            image: service.image?.src,
          })}
        />
        <div className="wrap">
          <Breadcrumb
            label={common.breadcrumb}
            crumbs={[
              { label: common.home, href: sitePath(locale) },
              { label: nav.services, href: sitePath(locale, 'services') },
              { label: service.title },
            ]}
          />
          <div className="editorial__head">
            <p className="caps">{nav.services}</p>
            <h1>{service.title}</h1>
            <p className="editorial__lead">{service.summary}</p>
            {chips.length > 0 && (
              <ul className="svx__chips" aria-label={text.highlights}>
                {chips.map(({ label, href }) => (
                  <li key={label}>
                    {href ? (
                      <Link className="svx__chip" href={href}>
                        {label}
                      </Link>
                    ) : (
                      <span className="svx__chip">{label}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <Link
              className="btn btn--ink btn--lg"
              href={`${sitePath(locale, 'quote')}?service=${service.id}`}
            >
              {common.askQuote} <Icon name="arrow" />
            </Link>
          </div>
          {service.image && (
            <Picture
              className="editorial__cover"
              image={service.image}
              sizes="(max-width: 1400px) 100vw, 1216px"
              priority
            />
          )}
          <RichBody body={service.body} />
          {service.secondImage && (
            <figure className="editorial__second">
              <Picture image={service.secondImage} sizes="(max-width: 1000px) 100vw, 860px" />
            </figure>
          )}
          {related.length > 0 && (
            <section className="others" aria-labelledby="related-title">
              <h2 id="related-title">{text.relatedCategories}</h2>
              <ul className="others__list" role="list">
                {related.map((category) => (
                  <li key={category.id}>
                    <CategoryCardLink
                      category={category}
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
