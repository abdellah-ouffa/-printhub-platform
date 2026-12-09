import { issueFormToken, isFormPurpose } from '@/domains/protection/formTokens'

export const dynamic = 'force-dynamic'

const HEADERS = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }

export function GET(request: Request): Response {
  const purpose = new URL(request.url).searchParams.get('purpose')
  if (!isFormPurpose(purpose)) {
    return Response.json({ error: 'invalid-form' }, { status: 400, headers: HEADERS })
  }
  return Response.json({ token: issueFormToken(purpose) }, { headers: HEADERS })
}
