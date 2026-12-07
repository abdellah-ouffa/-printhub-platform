import { draftMode } from 'next/headers'
import { redirect } from 'next/navigation'

export async function POST(): Promise<Response> {
  const preview = await draftMode()
  preview.disable()
  redirect('/fr')
}
