import config from '@payload-config'
import { getPayload } from 'payload'
import { env } from '@/config/env'
import { readDataset } from './dataset'
import { importArticles } from './importArticles'
import { importCategories, importServices } from './importCatalog'
import { importBusinessSettings, importHomepage } from './importGlobals'
import { importCampaigns, importClients } from './importMarketing'
import { importMedia } from './importMedia'
import { importProductMenu } from './importMenu'
import { importOffers } from './importOffers'
import { importStaff } from './importStaff'

if (!env.SHOW_DEMO_CONTENT) {
  throw new Error('Demo content can only be imported when SHOW_DEMO_CONTENT=true.')
}

const payload = await getPayload({ config })
const dataset = await readDataset()

await importStaff(payload)
const media = await importMedia(payload, dataset.media)
const services = await importServices(payload, media)
const categories = await importCategories(payload, dataset.categories, media, services)
await importArticles(payload, media)
await importCampaigns(payload, dataset.campaigns, media, categories)
await importClients(payload, dataset.clients, media)
await importHomepage(payload, media)
await importProductMenu(payload, dataset)
await importOffers(payload, dataset)
await importBusinessSettings(payload)

payload.logger.info('Demo content is ready. Existing records were left unchanged.')
process.exit(0)
