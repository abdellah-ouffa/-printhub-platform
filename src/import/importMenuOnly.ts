import config from '@payload-config'
import { getPayload } from 'payload'
import { env } from '@/config/env'
import { readDataset } from './dataset'
import { importProductMenu } from './importMenu'

if (!env.SHOW_DEMO_CONTENT) {
  throw new Error('Demo content can only be imported when SHOW_DEMO_CONTENT=true.')
}

const payload = await getPayload({ config })
await importProductMenu(payload, await readDataset())
payload.logger.info('The product menu is ready. An existing menu was left unchanged.')
process.exit(0)
