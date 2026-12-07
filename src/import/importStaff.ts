import type { Payload } from 'payload'
import { z } from 'zod'

const staffEnvironment = z
  .object({
    DEMO_ADMIN_EMAIL: z.email(),
    DEMO_EDITOR_EMAIL: z.email(),
    DEMO_SALES_EMAIL: z.email(),
    DEMO_STAFF_PASSWORD: z.string().min(16),
  })
  .transform((values) => ({
    password: values.DEMO_STAFF_PASSWORD,
    accounts: [
      { email: values.DEMO_ADMIN_EMAIL, role: 'admin' as const, name: 'Administration (démo)' },
      { email: values.DEMO_EDITOR_EMAIL, role: 'editor' as const, name: 'Contenu (démo)' },
      { email: values.DEMO_SALES_EMAIL, role: 'sales' as const, name: 'Commercial (démo)' },
    ],
  }))

export async function importStaff(payload: Payload): Promise<void> {
  const { password, accounts } = staffEnvironment.parse(process.env)
  for (const account of accounts) {
    const { totalDocs } = await payload.count({
      collection: 'users',
      where: { email: { equals: account.email } },
    })
    if (totalDocs === 0) {
      await payload.create({ collection: 'users', data: { ...account, password } })
    }
  }
}
