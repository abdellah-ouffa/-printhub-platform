import config from '@payload-config'
import { getPayload } from 'payload'
import { env } from '@/config/env'
import { readDataset } from './dataset'
import { importProductMenu } from './importMenu'

const RETIRED_IMAGE = /^menu-.*\.webp$/

if (!env.SHOW_DEMO_CONTENT) {
  throw new Error('Demo content can only be imported when SHOW_DEMO_CONTENT=true.')
}

const payload = await getPayload({ config })
const dataset = await readDataset()

const { totalDocs: ownFamilies } = await payload.count({
  collection: 'product-families',
  where: { isDemo: { not_equals: true } },
})
if (ownFamilies > 0) {
  throw new Error('The menu contains categories created by staff. Nothing was changed.')
}

await payload.delete({ collection: 'product-families', where: { isDemo: { equals: true } } })
await importProductMenu(payload, dataset)

const { docs } = await payload.find({
  collection: 'media',
  where: { and: [{ isDemo: { equals: true } }, { filename: { like: 'menu-' } }] },
  pagination: false,
  depth: 0,
})
const retired = docs.filter(({ filename }) => RETIRED_IMAGE.test(filename ?? ''))
for (const { id } of retired) await payload.delete({ collection: 'media', id })

payload.logger.info(
  `The product menu now has ${dataset.menu.length} categories. Old images removed: ${retired.length}.`,
)
process.exit(0)
