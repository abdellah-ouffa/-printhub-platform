import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { CategoryCard } from '@/domains/catalog/queries'
import type { HomepageView } from '@/domains/content/homepageQuery'
import { messagesFor } from '@/messages'
import { CategoryCardLink } from '../catalog/CategoryCardLink'
import { Icon } from '../Icon'
import { SectionTitle } from './SectionTitle'

type CatalogueSectionProps = {
  locale: Locale
  heading: HomepageView['catalogue']
  categories: CategoryCard[]
}

function chooseFeatured(categories: CategoryCard[], featuredIds: number[]): CategoryCard[] {
  const featured = featuredIds.flatMap((id) => categories.find((entry) => entry.id === id) ?? [])
  return featured.length > 0 ? featured : categories
}

export function CatalogueSection({ locale, heading, categories }: CatalogueSectionProps) {
  const { catalogue } = messagesFor(locale)
  if (categories.length === 0) return null
  return (
    <section className="section" id="catalogue" aria-labelledby="catalogue-title">
      <div className="wrap">
        <div className="sec-head">
          <p className="caps">{heading.kicker}</p>
          <h2 id="catalogue-title">
            <SectionTitle heading={heading} />
          </h2>
          <Link className="aside textlink" href={sitePath(locale, 'catalogue')}>
            {catalogue.all} <Icon name="arrow" />
          </Link>
        </div>
        <ul className="cat-grid" role="list">
          {chooseFeatured(categories, heading.featuredIds).map((category) => (
            <li key={category.id}>
              <CategoryCardLink
                category={category}
                locale={locale}
                sizes="(max-width: 760px) 44vw, 22vw"
              />
            </li>
          ))}
        </ul>
        <div className="home-catalogue__foot">
          <Link className="btn btn--line" href={sitePath(locale, 'catalogue')}>
            {catalogue.browse}
          </Link>
          <span>
            {catalogue.notListed}{' '}
            <Link className="textlink" href={sitePath(locale, 'quote')}>
              {catalogue.describeIt}
            </Link>
          </span>
        </div>
        {heading.note && <p className="work__note">{heading.note}</p>}
      </div>
    </section>
  )
}
