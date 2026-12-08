export const REQUEST_LIMITS = {
  form: 16 * 1024,
  quote: 60 * 1024 * 1024,
  upload: 16 * 1024 * 1024,
  api: 2 * 1024 * 1024,
}

const BODY_METHODS = new Set(['POST', 'PUT', 'PATCH'])
const AUTH_ROUTE =
  /^\/api\/(users|customers)\/(login|logout|forgot-password|reset-password|refresh-token|unlock|first-register|verify)(\/|$)/

function limitFor(path, contentType) {
  if (path === '/forms/quote') return REQUEST_LIMITS.quote
  if (path.startsWith('/forms/') || AUTH_ROUTE.test(path)) return REQUEST_LIMITS.form
  if (!path.startsWith('/api/')) return null
  return contentType.startsWith('multipart/form-data') ? REQUEST_LIMITS.upload : REQUEST_LIMITS.api
}

export function requestProblem(method, url, headers) {
  if (!BODY_METHODS.has(method)) return null
  const path = String(url ?? '').split('?')[0]
  const limit = limitFor(path, String(headers['content-type'] ?? ''))
  if (limit === null) return null
  const declared = headers['content-length']
  if (headers['transfer-encoding'] || declared === undefined || !/^\d+$/.test(declared)) {
    return { status: 411, error: 'length-required' }
  }
  return Number(declared) > limit ? { status: 413, error: 'too-large' } : null
}
