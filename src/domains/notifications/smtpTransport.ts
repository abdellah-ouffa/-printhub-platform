import nodemailer from 'nodemailer'
import type { TransportSettings } from './mailSettings'

export const SMTP_TIMEOUTS = {
  connectionTimeout: 15_000,
  greetingTimeout: 10_000,
  socketTimeout: 30_000,
  dnsTimeout: 10_000,
} as const

export const LONGEST_SEND_SECONDS = 90

export function transportOptions(settings: TransportSettings) {
  const encrypted = settings.secure || settings.requireTLS
  return {
    host: settings.host,
    port: settings.port,
    secure: settings.secure,
    requireTLS: settings.requireTLS,
    ignoreTLS: !encrypted,
    ...(settings.user && settings.password
      ? { auth: { user: settings.user, pass: settings.password } }
      : {}),
    tls: { rejectUnauthorized: true, minVersion: 'TLSv1.2' as const, servername: settings.host },
    ...SMTP_TIMEOUTS,
    pool: false as const,
    logger: false,
    debug: false,
    disableFileAccess: true,
    disableUrlAccess: true,
  }
}

export function createSmtpTransport(settings: TransportSettings) {
  return nodemailer.createTransport(transportOptions(settings))
}
