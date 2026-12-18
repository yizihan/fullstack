import { defineConfig } from '@playwright/test'
import { existsSync } from 'node:fs'

const channel = existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ? 'chrome' : undefined
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45000,
  use: {
    baseURL: 'http://127.0.0.1:4188',
    channel,
    viewport: { width: 1366, height: 768 },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run preview --loglevel=error -- --port 4188 --strictPort',
    url: 'http://127.0.0.1:4188',
    timeout: 45000,
  },
})
