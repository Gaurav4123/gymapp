import { defineConfig } from '@playwright/test'

const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  timeout: 45_000,
  reporter: 'list',
  projects: [
    // The installed Chrome is newer than the test browsers and behaves differently, so test both.
    { name: 'chrome', use: { ...phone, channel: 'chrome' } },
    { name: 'safari', use: { ...phone, browserName: 'webkit' } },
  ],
})
