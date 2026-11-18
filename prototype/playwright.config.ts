import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.spec.ts',
  fullyParallel: false,
  retries: 0,
  workers: 1,
  timeout: 120_000,
  use: {
    baseURL: 'http://localhost:4174',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    storageState: 'e2e/sesion.json',
  },
  webServer: {
    command: 'VITE_FAKE_TODAY=2026-11-11 npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4174 --strictPort',
    url: 'http://localhost:4174',
    reuseExistingServer: true,
    timeout: 120_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Pixel 7'], viewport: { width: 412, height: 892 } },
    },
    {
      name: 'webkit',
      use: { ...devices['iPhone 15 Pro'], viewport: { width: 393, height: 852 } },
    },
  ],
})
