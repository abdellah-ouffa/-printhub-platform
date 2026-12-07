import config from '@payload-config'
import { getPayload } from 'payload'
import { env } from '@/config/env'
import { readDataset } from './dataset'
import { importMedia } from './importMedia'
import { importClients } from './importMarketing'

if (!env.SHOW_DEMO_CONTENT) {
  throw new Error('Demo content can only be imported when SHOW_DEMO_CONTENT=true.')
}

const payload = await getPayload({ config })
const dataset = await readDataset()
const logos = new Set(dataset.clients.map(({ logo }) => logo))
const media = await importMedia(
  payload,
  dataset.media.filter(({ key }) => logos.has(key)),
)
await importClients(payload, dataset.clients, media)
payload.logger.info('The client logos are ready. Existing clients were left unchanged.')
process.exit(0)
