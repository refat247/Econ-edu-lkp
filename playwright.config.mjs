// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:36 Asia/Dhaka (corrected clock) · Reason: P2 e2e config (phone size 360×740)
import { defineConfig } from '@playwright/test';
const executablePath = process.env.CHROMIUM_PATH || undefined; // set when the Playwright browser download is unavailable
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5055',
    viewport: { width: 360, height: 740 },
    locale: 'bn-BD',
    timezoneId: 'Asia/Dhaka',
    launchOptions: executablePath ? { executablePath, args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader'] } : {},
    screenshot: 'only-on-failure',
  },
  webServer: { command: 'node tests/e2e/serve.mjs', url: 'http://127.0.0.1:5055/index.html', reuseExistingServer: false },
});
