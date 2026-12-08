import { installRequestGuard } from './request-guard.mjs'

installRequestGuard({ trustedProxySetting: process.env.TRUSTED_PROXIES })
await import('./server.js')
