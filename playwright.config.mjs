// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:50 Asia/Dhaka (corrected clock) · Reason: e2e config (phone size 360×740); admin runs after student
import { defineConfig } from '@playwright/test';
const executablePath = process.env.CHROMIUM_PATH || undefined; // set when the Playwright browser download is unavailable
const use = {
  baseURL: 'http://127.0.0.1:5055',
  viewport: { width: 360, height: 740 },
  locale: 'bn-BD',
  timezoneId: 'Asia/Dhaka',
  launchOptions: executablePath ? { executablePath, args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader'] } : {},
  screenshot: 'only-on-failure',
};
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  workers: 1,
  reporter: [['list']],
  use,
  projects: [
    { name: 'public', testMatch: /public\.spec\.mjs/ },
    { name: 'student', testMatch: /student\.spec\.mjs/, dependencies: ['public'] },
    { name: 'admin', testMatch: /admin\.spec\.mjs/, dependencies: ['student'] },
    // Map C5/C11/C12/C14 (Claude · claude-opus-5-5 · 2026-12-13 02:30 Asia/Dhaka): read-only checks, run last.
    { name: 'access', testMatch: /access\.spec\.mjs/, dependencies: ['admin'] },
  ],
  webServer: { command: 'node tests/e2e/serve.mjs', url: 'http://127.0.0.1:5055/index.html', reuseExistingServer: false },
});
