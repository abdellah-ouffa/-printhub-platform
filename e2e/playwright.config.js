import { defineConfig, devices } from '@playwright/test'
import { BASE_URL } from './support/staff.js'

const channel = process.env.PLAYWRIGHT_CHANNEL ?? 'chrome'
const chrome = { browserName: 'chromium', ...(channel === 'chromium' ? {} : { channel }) }

export default defineConfig({
  testDir: './tests',
  globalSetup: './support/global-setup.js',
  outputDir: './test-output',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  forbidOnly: true,
  retries: 0,
  reporter: process.env.PLAYWRIGHT_JSON_OUTPUT_NAME ? [['list'], ['json']] : 'list',
  use: { baseURL: BASE_URL, trace: 'retain-on-failure', ...chrome },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['iPhone 14'], ...chrome }, grep: /@responsive/ },
    { name: 'small-phone', use: { ...devices['iPhone SE'], ...chrome }, grep: /@responsive/ },
    { name: 'tablet', use: { ...devices['iPad Mini'], ...chrome }, grep: /@responsive/ },
  ],
})
