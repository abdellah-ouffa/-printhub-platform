import type { Payload } from 'payload'

export type SecurityEvent =
  | 'rate-limited'
  | 'form-token-rejected'
  | 'form-token-replayed'
  | 'honeypot-filled'
  | 'body-rejected'
  | 'native-login-refused'
  | 'recovery-refused'
  | 'protection-unavailable'

type Details = { route: string; client: string; rule?: string; reason?: string }

export function logSecurityEvent(payload: Payload, event: SecurityEvent, details: Details): void {
  const entry = { security: event, ...details }
  if (event === 'protection-unavailable') payload.logger.error(entry)
  else payload.logger.warn(entry)
}
