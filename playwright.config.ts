import { defineConfig, devices } from '@playwright/test'

const chromiumPath = process.env.PW_CHROMIUM_PATH
// Port configurable pour éviter qu'un serveur d'une autre session soit réutilisé par erreur.
const port = Number(process.env.PW_PORT ?? 4173)

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    locale: 'fr-FR',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        launchOptions: chromiumPath ? { executablePath: chromiumPath } : {},
      },
    },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    // Réutiliser un serveur existant seulement sur demande explicite (PW_REUSE=1).
    reuseExistingServer: process.env.PW_REUSE === '1',
    timeout: 120_000,
  },
})
