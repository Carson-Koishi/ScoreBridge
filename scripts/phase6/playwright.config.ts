import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import base from '../../playwright.config'

// Run the complete existing suite without stopping the user's :4173 preview.
export default defineConfig({
  ...base,
  testDir: fileURLToPath(new URL('../../tests/e2e',import.meta.url)),
  outputDir: fileURLToPath(new URL('../../test-results/phase6',import.meta.url)),
  use: { ...base.use,baseURL:'http://127.0.0.1:4178' },
  webServer: { command:'npm run preview -- --port 4178 --strictPort',url:'http://127.0.0.1:4178',reuseExistingServer:false,timeout:30_000 },
})
