import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  forbidOnly: Boolean(process.env['CI']),
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4173',
    // PW_CHANNEL=msedge memakai browser yang sudah terpasang, tanpa unduhan Playwright.
    channel: process.env['PW_CHANNEL'],
  },
  // Diuji terhadap hasil build, bukan server pengembangan.
  webServer: {
    command: 'pnpm build && pnpm --filter @makkah/web preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
  },
})
