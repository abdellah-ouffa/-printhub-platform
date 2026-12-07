import { defineConfig, devices } from '@playwright/test'

const chrome = { browserName: 'chromium', channel: 'chrome' }

export default defineConfig({
  testDir: './tests',
  outputDir: './test-output',
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://localhost:3000', trace: 'retain-on-failure', ...chrome },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['iPhone 14'], ...chrome }, grep: /@responsive/ },
    { name: 'small-phone', use: { ...devices['iPhone SE'], ...chrome }, grep: /@responsive/ },
    { name: 'tablet', use: { ...devices['iPad Mini'], ...chrome }, grep: /@responsive/ },
  ],
})
