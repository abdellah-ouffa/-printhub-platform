import config from '@payload-config'
import { getPayload } from 'payload'
import { env } from '@/config/env'
import { readDataset } from './dataset'
import { importOffers } from './importOffers'

if (!env.SHOW_DEMO_CONTENT) {
  throw new Error('Demo content can only be imported when SHOW_DEMO_CONTENT=true.')
}

const payload = await getPayload({ config })
await importOffers(payload, await readDataset())
payload.logger.info('The offers are ready. Existing offers were left unchanged.')
process.exit(0)
