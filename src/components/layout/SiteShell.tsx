import Link from 'next/link'
import type { ReactNode } from 'react'
import type { Locale } from '@/config/locales'
import type { LocalizedPaths } from '@/config/routes'
import { findActiveAnnouncement } from '@/domains/campaigns/queries'
import { listServices } from '@/domains/catalog/queries'
import { listPublishedReviews } from '@/domains/community/reviewQuery'
import { getBusiness } from '@/domains/content/settingsQuery'
import { isPreviewing } from '@/domains/identity/viewer'
import { listMenuFamilies } from '@/domains/navigation/productMenuQuery'
import { buildSearchIndex } from '@/domains/search/searchIndex'
import { messagesFor } from '@/messages'
import { ReviewDialog } from '../community/ReviewDialog'
import { CommunitySection } from './CommunitySection'
import { NavigationProgress } from './NavigationProgress'
import { SiteFooter } from './SiteFooter'
import { SiteHeader } from './SiteHeader'

type SiteShellProps = { locale: Locale; paths: LocalizedPaths; children: ReactNode }

export async function SiteShell({ locale, paths, children }: SiteShellProps) {
  const { common, nav, reviews, search } = messagesFor(locale)
  const [business, services, announcement, publishedReviews, isPreview, families, searchIndex] =
    await Promise.all([
      getBusiness(locale),
      listServices(locale),
      findActiveAnnouncement(locale),
      listPublishedReviews(),
      isPreviewing(),
      listMenuFamilies(locale),
      buildSearchIndex(locale),
    ])
  return (
    <>
      <NavigationProgress />
      <a className="skip" href="#content">
        {common.skip}
      </a>
      {isPreview && (
        <form className="notice-bar notice-bar--preview" action="/preview/exit" method="post">
          <span>{common.previewNotice}</span>
          <button type="submit">{common.exitPreview}</button>
        </form>
      )}
      {announcement && (
        <p className="announcement">
          {announcement.href ? (
            <Link href={announcement.href}>{announcement.message}</Link>
          ) : (
            announcement.message
          )}
        </p>
      )}
      <SiteHeader
        locale={locale}
        paths={paths}
        text={{ common, nav, search }}
        searchIndex={searchIndex}
        socialLinks={business.socialLinks}
        families={families}
      />
      {children}
      <CommunitySection locale={locale} socialLinks={business.socialLinks} />
      <ReviewDialog
        locale={locale}
        text={reviews}
        closeLabel={common.close}
        reviews={publishedReviews}
      />
      <SiteFooter locale={locale} paths={paths} tagline={business.tagline} services={services} />
    </>
  )
}
