import type { Metadata } from 'next'
import { ArticleCardLink } from '@/components/content/ArticleCardLink'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { SiteShell } from '@/components/layout/SiteShell'
import { pathsForSection, sitePath } from '@/config/routes'
import { listReleasedArticles } from '@/domains/content/articleQueries'
import { messagesFor } from '@/messages'
import { requireLocale, type LocaleParams } from '../pageLocale'
import { pageMetadata } from '../pageMetadata'

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = requireLocale((await params).locale)
  return pageMetadata({ locale, paths: pathsForSection('news'), ...messagesFor(locale).seo.news })
}

export default async function NewsPage({ params }: LocaleParams) {
  const locale = requireLocale((await params).locale)
  const { common, nav, news } = messagesFor(locale)
  const articles = await listReleasedArticles(locale)
  return (
    <SiteShell locale={locale} paths={pathsForSection('news')}>
      <main id="content" className="catalogue">
        <div className="wrap">
          <Breadcrumb
            label={common.breadcrumb}
            crumbs={[{ label: common.home, href: sitePath(locale) }, { label: nav.news }]}
          />
          <div className="catalogue__head">
            <p className="caps">{nav.news}</p>
            <h1>{news.title}</h1>
            <p>{news.intro}</p>
          </div>
          {articles.length === 0 && <p className="empty-state">{news.empty}</p>}
          <ul className="news-grid" role="list">
            {articles.map((article, index) => (
              <li key={article.id}>
                <ArticleCardLink article={article} locale={locale} priority={index < 3} />
              </li>
            ))}
          </ul>
        </div>
      </main>
    </SiteShell>
  )
}
