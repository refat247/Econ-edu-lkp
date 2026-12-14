// Writer: Claude · model claude-opus-5-5 · 2026-12-14 05:50 Asia/Dhaka · Reason: GitHub Pages demo test at phone size, served under /Econ-edu-lkp/
import { defineConfig } from '@playwright/test';
const executablePath = process.env.CHROMIUM_PATH || undefined;
export default defineConfig({
  testDir: 'tests/pages',
  timeout: 30000,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:5056/Econ-edu-lkp/',
    viewport: { width: 360, height: 740 },
    locale: 'bn-BD',
    timezoneId: 'Asia/Dhaka',
    launchOptions: executablePath ? { executablePath, args: ['--no-sandbox', '--disable-gpu'] } : {},
  },
  webServer: { command: 'node tests/pages/serve-pages.mjs', url: 'http://127.0.0.1:5056/Econ-edu-lkp/index.html', reuseExistingServer: false },
});
