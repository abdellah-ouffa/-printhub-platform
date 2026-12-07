import config from '@payload-config'
import { getPayload } from 'payload'
import { env } from '@/config/env'
import { TRANSLATED_LOCALES } from './importContext'
import { readDataset } from './dataset'
import { HOMEPAGE } from './homepageContent'
import { importServices } from './importCatalog'
import { importMedia } from './importMedia'

if (!env.SHOW_DEMO_CONTENT) {
  throw new Error('Demo content can only be imported when SHOW_DEMO_CONTENT=true.')
}

const PREVIOUS_TITLES = { fr: 'Six savoir-faire,', ar: 'ست خبرات،', en: 'Six crafts,' }

const payload = await getPayload({ config })
const dataset = await readDataset()
const media = await importMedia(payload, dataset.media)
await importServices(payload, media)
for (const locale of ['fr', ...TRANSLATED_LOCALES] as const) {
  const homepage = await payload.findGlobal({ slug: 'homepage', locale, depth: 0 })
  if (homepage.services?.title !== PREVIOUS_TITLES[locale]) continue
  await payload.updateGlobal({
    slug: 'homepage',
    locale,
    data: { services: { ...homepage.services, title: HOMEPAGE[locale].services.title } },
  })
}
payload.logger.info('The services are ready. Changes made in the admin were kept.')
process.exit(0)
