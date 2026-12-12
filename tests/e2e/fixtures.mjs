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
    const real = problems.filter((p) => !(allow403 && /status of 403/.test(p)));
    expect(real, 'no console errors or CSP violations').toEqual([]);
  },
});
export { expect };

export async function login(page, email, landing = '**/exams.html') {
  await page.goto('/login.html');
  await page.fill('#login-form input[name=email]', email);
  await page.fill('#login-form input[name=password]', PW);
  await page.click('#login-form button[type=submit]');
  await page.waitForURL(landing);
}
