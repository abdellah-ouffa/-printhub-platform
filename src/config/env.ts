import { z } from 'zod'

const booleanFlag = z.enum(['true', 'false']).transform((value) => value === 'true')

const environmentSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PAYLOAD_SECRET: z.string().min(32),
  SERVER_URL: z.url(),
  MEDIA_DIR: z.string().min(1).default('storage/media'),
  ARTWORK_DIR: z.string().min(1).default('storage/artwork'),
  SHOW_DEMO_CONTENT: booleanFlag.default(false),
  SECURE_COOKIES: booleanFlag.default(true),
})

export const env = environmentSchema.parse(process.env)
