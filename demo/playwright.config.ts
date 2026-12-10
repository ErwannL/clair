import { defineConfig, devices } from '@playwright/test'

// Chromium (pas WebKit) émulant l'iPhone 13.
const { defaultBrowserType: _browser, ...mobile } = devices['iPhone 13']
void _browser
const chromiumPath = process.env.PW_CHROMIUM_PATH

export default defineConfig({
  testDir: '.',
  testMatch: 'demo.spec.ts',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 180_000,
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'fr-FR',
    viewport: { width: 1280, height: 720 },
    video: { mode: 'on', size: { width: 1280, height: 720 } },
  },
  projects: [
    {
      name: 'demo',
      grep: /démo bureau/,
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 720 },
        launchOptions: chromiumPath ? { executablePath: chromiumPath } : {},
      },
    },
    {
      name: 'mobile',
      grep: /démo mobile/,
      use: {
        ...mobile,
        viewport: { width: 390, height: 844 },
        launchOptions: chromiumPath ? { executablePath: chromiumPath } : {},
      },
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    cwd: '..',
  },
})
