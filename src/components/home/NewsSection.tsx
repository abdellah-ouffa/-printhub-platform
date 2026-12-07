import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { ArticleCard } from '@/domains/content/articleQueries'
import type { Heading } from '@/domains/content/homepageQuery'
import { messagesFor } from '@/messages'
import { ArticleCardLink } from '../content/ArticleCardLink'
import { Icon } from '../Icon'
import { SectionTitle } from './SectionTitle'

const LATEST_COUNT = 3

type NewsSectionProps = { locale: Locale; heading: Heading; articles: ArticleCard[] }

export function NewsSection({ locale, heading, articles }: NewsSectionProps) {
  if (articles.length === 0) return null
  return (
    <section className="section section--news" id="news" aria-labelledby="news-title">
      <div className="wrap">
        <div className="sec-head">
          <p className="caps">{heading.kicker}</p>
          <h2 id="news-title">
            <SectionTitle heading={heading} />
          </h2>
          <Link className="aside textlink" href={sitePath(locale, 'news')}>
            {messagesFor(locale).news.all} <Icon name="arrow" />
          </Link>
        </div>
        <ul className="news-grid" role="list">
          {articles.slice(0, LATEST_COUNT).map((article) => (
            <li key={article.id}>
              <ArticleCardLink article={article} locale={locale} headingLevel="h3" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
