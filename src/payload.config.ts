import path from 'node:path'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { ar } from '@payloadcms/translations/languages/ar'
import { en } from '@payloadcms/translations/languages/en'
import { fr } from '@payloadcms/translations/languages/fr'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { env } from '@/config/env'
import { ADMIN_TRANSLATIONS } from '@/config/adminLabels'
import { DEFAULT_LOCALE } from '@/config/locales'
import { Announcements } from '@/domains/campaigns/Announcements'
import { Campaigns } from '@/domains/campaigns/Campaigns'
import { Categories } from '@/domains/catalog/Categories'
import { ProductFamilies } from './domains/navigation/ProductFamilies'
import { Offers } from '@/domains/offers/Offers'
import { Services } from '@/domains/catalog/Services'
import { ClientReferences } from '@/domains/clients/ClientReferences'
import { NewsletterSubscribers } from '@/domains/community/NewsletterSubscribers'
import { Reviews } from '@/domains/community/Reviews'
import { articleEditor } from '@/domains/content/articleEditor'
import { Articles } from '@/domains/content/Articles'
import { BusinessSettings } from '@/domains/content/BusinessSettings'
import { Homepage } from '@/domains/content/Homepage'
import { EnquiryArtwork } from '@/domains/enquiries/EnquiryArtwork'
import { QuoteRequests } from '@/domains/enquiries/QuoteRequests'
import { Customers } from '@/domains/customers/Customers'
import { Users } from '@/domains/identity/Users'
import { Media } from '@/domains/media/Media'
import { NotificationSettings } from '@/domains/notifications/NotificationSettings'
import { payloadEmail } from '@/domains/notifications/payloadEmail'
import { PublicationState } from '@/domains/publishing/PublicationState'

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024
const sourceDirectory = path.resolve(process.cwd(), 'src')

export default buildConfig({
  secret: env.PAYLOAD_SECRET,
  serverURL: env.SERVER_URL,
  csrf: [env.SERVER_URL],
  cors: [env.SERVER_URL],
  telemetry: false,
  graphQL: { disable: true },
  email: payloadEmail(),
  admin: {
    user: Users.slug,
    dateFormat: 'PPp',
    importMap: { baseDir: sourceDirectory },
    components: {
      graphics: {
        Logo: '/components/admin/AdminBrand#AdminLogo',
        Icon: '/components/admin/AdminBrand#AdminIcon',
      },
      afterLogin: ['/components/admin/AdminBrand#AdminSignature'],
      afterNavLinks: ['/components/admin/AdminBrand#AdminSignature'],
      actions: ['/components/admin/InterfaceLanguage#InterfaceLanguage'],
    },
    meta: {
      titleSuffix: ' · PrintHub',
      applicationName: 'PrintHub',
      defaultOGImageType: 'off',
      icons: [
        { rel: 'icon', type: 'image/png', sizes: '256x256', url: '/icon.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', url: '/apple-icon.png' },
      ],
      openGraph: { siteName: 'PrintHub', title: 'PrintHub' },
    },
  },
  i18n: {
    supportedLanguages: { fr, ar, en },
    fallbackLanguage: 'fr',
    translations: ADMIN_TRANSLATIONS,
  },
  localization: {
    defaultLocale: DEFAULT_LOCALE,
    fallback: false,
    locales: [
      { code: 'fr', label: 'Français' },
      { code: 'ar', label: 'العربية', rtl: true },
      { code: 'en', label: 'English' },
    ],
  },
  collections: [
    Categories,
    Services,
    ProductFamilies,
    Articles,
    Campaigns,
    Offers,
    Announcements,
    ClientReferences,
    Media,
    QuoteRequests,
    EnquiryArtwork,
    Reviews,
    NewsletterSubscribers,
    Customers,
    Users,
  ],
  globals: [Homepage, BusinessSettings, PublicationState, NotificationSettings],
  editor: articleEditor,
  db: postgresAdapter({
    pool: { connectionString: env.DATABASE_URL, max: 10 },
    push: false,
    migrationDir: path.resolve(sourceDirectory, 'migrations'),
  }),
  upload: { limits: { fileSize: MAX_UPLOAD_BYTES }, abortOnLimit: true },
  typescript: { outputFile: path.resolve(sourceDirectory, 'payload-types.ts') },
  sharp,
})
