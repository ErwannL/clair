import { defineConfig, devices } from '@playwright/test'

// Chromium (pas WebKit) émulant l'iPhone 13.
const { defaultBrowserType: _browser, ...mobile } = devices['iPhone 13']
void _browser
const chromiumPath = process.env.PW_CHROMIUM_PATH
// Port configurable pour éviter qu'un serveur d'une autre session soit réutilisé par erreur.
const port = Number(process.env.PW_PORT ?? 4173)

export default defineConfig({
  testDir: '.',
  testMatch: 'demo.spec.ts',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? 'github' : 'list',
  timeout: 420_000,
  use: {
    baseURL: `http://localhost:${port}`,
    locale: 'fr-FR',
    colorScheme: 'dark',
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
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    // Réutiliser un serveur existant seulement sur demande explicite (PW_REUSE=1).
    reuseExistingServer: process.env.PW_REUSE === '1',
    timeout: 120_000,
    cwd: '..',
  },
})
