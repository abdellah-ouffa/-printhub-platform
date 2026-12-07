import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { formatDate } from '@/components/content/formatDate'
import { RichBody } from '@/components/content/RichBody'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { SiteShell } from '@/components/layout/SiteShell'
import { Picture } from '@/components/Picture'
import { pathsForSlugs, sitePath } from '@/config/routes'
import { getReleasedArticle } from '@/domains/content/articleQueries'
import { messagesFor } from '@/messages'
import { fill } from '@/messages/fill'
import { readSlugParams, type SlugParams } from '../../pageLocale'
import { pageMetadata } from '../../pageMetadata'
import { StructuredData } from '@/components/seo/StructuredData'
import { articleData } from '@/domains/seo/structuredData'

export async function generateMetadata({ params }: SlugParams): Promise<Metadata> {
  const { locale, slug } = await readSlugParams(params)
  const article = await getReleasedArticle(locale, slug)
  if (!article) return {}
  return pageMetadata({
    locale,
    paths: pathsForSlugs('news', article.slugs),
    title: fill(messagesFor(locale).seo.articleTitle, { name: article.title }),
    description: article.excerpt,
    image: article.cover,
    type: 'article',
  })
}

export default async function ArticlePage({ params }: SlugParams) {
  const { locale, slug } = await readSlugParams(params)
  const article = await getReleasedArticle(locale, slug)
  if (!article) notFound()
  const { common, nav, news } = messagesFor(locale)
  return (
    <SiteShell locale={locale} paths={pathsForSlugs('news', article.slugs)}>
      <main id="content" className="editorial">
        <StructuredData
          data={articleData(locale, {
            title: article.title,
            description: article.excerpt,
            path: sitePath(locale, 'news', article.slug),
            image: article.cover?.src,
            publishedAt: article.publishedAt,
          })}
        />
        <article className="wrap">
          <Breadcrumb
            label={common.breadcrumb}
            crumbs={[
              { label: common.home, href: sitePath(locale) },
              { label: nav.news, href: sitePath(locale, 'news') },
              { label: article.title },
            ]}
          />
          <div className="editorial__head">
            <time className="caps" dateTime={article.publishedAt}>
              {formatDate(article.publishedAt, locale)}
            </time>
            <h1>{article.title}</h1>
            <p className="editorial__lead">{article.excerpt}</p>
          </div>
          {article.cover && (
            <Picture
              className="editorial__cover"
              image={article.cover}
              sizes="(max-width: 1400px) 100vw, 1216px"
              priority
            />
          )}
          <RichBody body={article.body} />
          <Link className="textlink" href={sitePath(locale, 'news')}>
            {news.back}
          </Link>
        </article>
      </main>
    </SiteShell>
  )
}
