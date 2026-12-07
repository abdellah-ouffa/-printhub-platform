import Link from 'next/link'
import type { Locale } from '@/config/locales'
import { sitePath } from '@/config/routes'
import type { ArticleCard } from '@/domains/content/articleQueries'
import { Icon } from '../Icon'
import { Picture } from '../Picture'
import { formatDate } from './formatDate'

type ArticleCardLinkProps = {
  article: ArticleCard
  locale: Locale
  headingLevel?: 'h2' | 'h3'
  priority?: boolean
}

export function ArticleCardLink({
  article,
  locale,
  headingLevel: Heading = 'h2',
  priority = false,
}: ArticleCardLinkProps) {
  return (
    <Link className="news-card" href={sitePath(locale, 'news', article.slug)}>
      {article.cover && (
        <span className="news-card__image">
          <Picture
            image={article.cover}
            sizes="(max-width: 760px) calc(100vw - 40px), 30vw"
            priority={priority}
          />
        </span>
      )}
      <span className="news-card__body">
        <Heading className="news-card__title">{article.title}</Heading>
        <span className="news-card__excerpt">{article.excerpt}</span>
        <span className="news-card__foot">
          <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, locale)}</time>
          <span className="card-go">
            <Icon name="arrow" />
          </span>
        </span>
      </span>
    </Link>
  )
}
