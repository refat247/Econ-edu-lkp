// Writer: Claude · model claude-opus-5-5 · 2026-12-13 01:29 Asia/Dhaka · Reason: config for the demo screenshot run only
import { defineConfig } from '@playwright/test';
const executablePath = process.env.CHROMIUM_PATH || undefined;
export default defineConfig({
  testDir: 'tests/demo', timeout: 90000, workers: 1, reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:5055', locale: 'bn-BD', timezoneId: 'Asia/Dhaka',
    launchOptions: executablePath ? { executablePath, args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader'] } : {} },
  webServer: { command: 'node tests/e2e/serve.mjs', url: 'http://127.0.0.1:5055/index.html', reuseExistingServer: false },
});
