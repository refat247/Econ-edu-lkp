// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:50 Asia/Dhaka (corrected clock) · Reason: shared e2e checks (no console/CSP errors, no sideways scroll at 360px, screenshots) and login
import { test as base, expect } from '@playwright/test';

export const PW = 'synthetic-only-123'; // synthetic emulator users only

export const test = base.extend({
  page: async ({ page }, use, info) => {
    const problems = [];
    page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
    page.on('pageerror', (e) => problems.push(String(e)));
    page.on('dialog', (d) => d.accept()); // confirm() before submit / release
    await use(page);
    await page.screenshot({ path: `test-results/screens/${info.project.name}-${info.title.replace(/[^\w]+/g, '-')}.png`, fullPage: true });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, 'no sideways scrolling at 360px').toBeLessThanOrEqual(0);
    // A draft read is meant to be refused by the rules; the browser logs that 403. Only tests that say so may have it.
    const allow403 = info.annotations.some((a) => a.type === 'expected-403');
    // Map C12 (Claude · claude-opus-5-5 · 2026-12-13 02:30 Asia/Dhaka): the 404-page test expects the browser's own 404 line.
    const allow404 = info.annotations.some((a) => a.type === 'expected-404');
    const real = problems.filter((p) => !(allow403 && /status of 403/.test(p)) && !(allow404 && /status of 404/.test(p)));
    expect(real, 'no console errors or CSP violations').toEqual([]);
  },
});
export { expect };

export async function login(page, email, landing = '**/exams.html') {
  await page.goto('/login.html');
  await page.fill('#login-form input[name=email]', email);
  await page.fill('#login-form input[name=password]', PW);
  await page.click('#login-form button[type=submit]');
  // P6 R2 (Claude · claude-opus-5-5 · 2026-12-13 01:07 Asia/Dhaka): the login page's own redirect can abort the
  // navigation Playwright is watching (net::ERR_ABORTED). Wait again for the same page; any other error still fails.
  for (let i = 0; ; i += 1) {
    try { await page.waitForURL(landing); return; } catch (e) {
      if (i >= 2 || !/ERR_ABORTED|frame was detached/.test(String(e))) throw e;
    }
  }
}
