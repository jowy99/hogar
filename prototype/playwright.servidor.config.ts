import { defineConfig, devices } from '@playwright/test'

/** E2E contra el servidor real (server/) con datos ficticios en memoria. `npm run e2e:servidor`. */
const API = 'http://localhost:8788'
const APP = 'http://localhost:4175'
/** Misma app sin identidad de prueba: acceso y hogar reales (CON-06, CON-07). */
const APP_REAL = 'http://localhost:4176'

export default defineConfig({
  testDir: 'e2e-servidor',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  timeout: 120_000,
  use: { baseURL: APP, screenshot: 'only-on-failure' },
  webServer: [
    {
      command: 'npm start',
      cwd: '../server',
      url: `${API}/health`,
      env: { PORT: '8788', CORS_ORIGINS: `${APP},${APP_REAL}`, APP_URL: APP_REAL, AUTH_IP_LIMIT: '1000' },
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: `VITE_FAKE_TODAY=2026-11-11 VITE_TEST_ACCOUNT=a1a1a1a1-0000-0000-0000-000000000001 npx vite build --outDir dist-e2e-servidor && npx vite preview --outDir dist-e2e-servidor --port 4175 --strictPort`,
      url: APP,
      env: { VITE_SYNC_URL: API, VITE_FAKE_TODAY: '2026-11-11', VITE_TEST_ACCOUNT: 'a1a1a1a1-0000-0000-0000-000000000001' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `VITE_FAKE_TODAY=2026-11-11 npx vite build --outDir dist-e2e-real && npx vite preview --outDir dist-e2e-real --port 4176 --strictPort`,
      url: APP_REAL,
      env: { VITE_SYNC_URL: API, VITE_FAKE_TODAY: '2026-11-11' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
  projects: [
    { name: 'chromium', use: { ...devices['Pixel 7'], viewport: { width: 412, height: 892 } } },
    { name: 'webkit', use: { ...devices['iPhone 15 Pro'], viewport: { width: 393, height: 852 } } },
  ],
})
