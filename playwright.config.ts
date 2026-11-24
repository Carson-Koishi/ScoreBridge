import { defineConfig, devices } from '@playwright/test'
const browserName = (process.env.PLAYWRIGHT_BROWSER ?? 'chromium') as 'chromium' | 'firefox' | 'webkit'
if (!['chromium','firefox','webkit'].includes(browserName)) throw new Error('Unsupported PLAYWRIGHT_BROWSER')

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    browserName,
    channel: browserName === 'chromium' ? process.env.PLAYWRIGHT_CHANNEL : undefined,
    viewport: { width: 1440, height: 1000 },
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
