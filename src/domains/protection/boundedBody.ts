export type BodyProblem = 'length-required' | 'too-large' | 'too-slow' | 'unreadable'

export function declaredLengthProblem(headers: Headers, maxBytes: number): BodyProblem | null {
  const declared = headers.get('content-length')
  if (declared === null || !/^\d+$/.test(declared)) return 'length-required'
  return Number(declared) > maxBytes ? 'too-large' : null
}

export async function readBoundedBody(
  request: Request,
  maxBytes: number,
  deadlineMs: number,
): Promise<Uint8Array | BodyProblem> {
  const problem = declaredLengthProblem(request.headers, maxBytes)
  if (problem) return problem
  if (!request.body) return new Uint8Array()
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let received = 0
  let isLate = false
  const deadline = setTimeout(() => {
    isLate = true
    void reader.cancel().catch(() => undefined)
  }, deadlineMs)
  try {
    for (let next = await reader.read(); !next.done; next = await reader.read()) {
      received += next.value.byteLength
      if (received > maxBytes) {
        await reader.cancel()
        return 'too-large'
      }
      chunks.push(next.value)
    }
  } catch {
    return isLate ? 'too-slow' : 'unreadable'
  } finally {
    clearTimeout(deadline)
  }
  if (isLate) return 'too-slow'
  const body = new Uint8Array(received)
  let offset = 0
  for (const chunk of chunks) {
    body.set(chunk, offset)
    offset += chunk.byteLength
  }
  return body
}

export function parseJsonBody(body: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(body))
  } catch {
    return null
  }
}

export async function parseFormBody(body: Uint8Array, contentType: string | null) {
  if (!contentType?.startsWith('multipart/form-data')) return null
  return new Response(body, { headers: { 'content-type': contentType } })
    .formData()
    .catch(() => null)
}
