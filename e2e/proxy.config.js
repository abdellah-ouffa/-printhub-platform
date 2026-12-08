import { defineConfig } from '@playwright/test'
import base from './playwright.config.js'

const PROXY_URL = process.env.PROXY_URL

if (!PROXY_URL) throw new Error('Set PROXY_URL to the reverse proxy in front of the test stack.')

export default defineConfig({
  ...base,
  testDir: './proxy',
  use: { ...base.use, baseURL: PROXY_URL },
  projects: [{ name: 'proxy' }],
})
