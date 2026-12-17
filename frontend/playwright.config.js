import { defineConfig } from '@playwright/test'
import { backendPython } from './backend-python.js'
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 240000,
  expect: { timeout: 45000 },
  use: {
    actionTimeout: 45000,
    baseURL: 'http://127.0.0.1:5175',
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
  webServer: [
    {
      command: `"${backendPython}" e2e_server.py`,
      cwd: '../backend',
      timeout: 180000,
      url: 'http://127.0.0.1:18080/api/v1/health',
    },
    {
      command:
        'npm run preview -- --outDir dist-e2e --host 127.0.0.1 --port 5175 --strictPort',
      url: 'http://127.0.0.1:5175',
      timeout: 120000,
    },
  ],
})
