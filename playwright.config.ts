import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  // Satu per satu: beberapa dunia sekaligus berebut GPU dan membuat waktunya tidak bisa dipercaya.
  workers: 1,
  forbidOnly: Boolean(process.env['CI']),
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://localhost:4173',
    // PW_CHANNEL=msedge memakai browser yang sudah terpasang, tanpa unduhan Playwright.
    channel: process.env['PW_CHANNEL'],
    launchOptions: { args: ['--enable-unsafe-webgpu', '--enable-gpu', '--ignore-gpu-blocklist'] },
  },
  // Diuji terhadap hasil build, bukan server pengembangan.
  webServer: {
    command: 'pnpm build && pnpm --filter @makkah/web preview --port 4173 --strictPort',
    timeout: 120_000,
    reuseExistingServer: !process.env['CI'],
    url: 'http://localhost:4173',
  },
})
