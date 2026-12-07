import { defineConfig } from '@playwright/test'
import base from './playwright.config.js'

export default defineConfig({
  ...base,
  testDir: './screenshots',
  projects: [{ name: 'desktop', use: { viewport: { width: 1440, height: 900 } } }],
})
