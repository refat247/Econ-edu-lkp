// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:36 Asia/Dhaka (corrected clock)
// Reason: P2 US1 browser check on the emulator with the synthetic seed: login → exam → submit → result.
import { test, expect } from '@playwright/test';

const PW = 'synthetic-only-123'; // synthetic emulator users only

let problems;
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('pageerror', (e) => problems.push(String(e)));
});
test.afterEach(async ({ page }, info) => {
  await page.screenshot({ path: `test-results/screens/${info.title.replace(/[^\w]+/g, '-')}.png`, fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, 'no sideways scrolling at 360px').toBeLessThanOrEqual(0);
  expect(problems, 'no console errors or CSP violations').toEqual([]);
});

async function login(page, email) {
  await page.goto('/login.html');
  await page.fill('#login-form input[name=email]', email);
  await page.fill('#login-form input[name=password]', PW);
  await page.click('#login-form button[type=submit]');
  await page.waitForURL('**/exams.html');
}

test('logged-out visitor is sent to login', async ({ page }) => {
  await page.goto('/exams.html');
  await page.waitForURL('**/login.html?next=exams.html');
  await expect(page.locator('#google')).toBeVisible();
});

test('paid student takes the live exam and submits', async ({ page }) => {
  await login(page, 'student03@example.test');
  await expect(page.locator('#access')).toContainText('চালু আছে');
  const live = page.locator('[data-exam="ex-live"]');
  await expect(live).toContainText('চলছে');
  await live.getByRole('link', { name: 'পরীক্ষা দিন' }).click();
  await page.click('#start');
  await expect(page.locator('#paper')).toBeVisible();
  await expect(page.locator('.question')).toHaveCount(10);
  await expect(page.locator('#timer')).toHaveText(/^[০-৯]{2}:[০-৯]{2}$/);
  const qs = page.locator('.question');
  for (let i = 0; i < 3; i++) await qs.nth(i).locator('.option').nth(i % 4).click();
  await expect(page.locator('#answered')).toContainText('৩ / ১০');
  await expect(page.locator('#save-state')).toHaveText('সংরক্ষিত', { timeout: 10000 });
  // reload resumes the same attempt with saved answers
  await page.reload();
  await expect(page.locator('#answered')).toContainText('৩ / ১০');
  page.once('dialog', (d) => d.accept());
  await page.click('#submit');
  await expect(page.locator('#done-text')).toContainText('জমা হয়েছে');
  await page.goto('/exams.html');
  await expect(page.locator('[data-exam="ex-live"]')).toContainText('জমা দেওয়া হয়েছে');
});

test('student sees own score, batch average and answer review after release', async ({ page }) => {
  await login(page, 'student01@example.test');
  await page.locator('[data-exam="ex-released"]').getByRole('link', { name: 'ফল দেখুন' }).click();
  await expect(page.getByTestId('my-score')).toHaveText(/^[০-৯]+ \/ ১০$/);
  await expect(page.getByTestId('batch-avg')).toContainText('১৫ জন');
  await expect(page.locator('.review')).toHaveCount(10);
});

test('closed exam without release shows no result', async ({ page }) => {
  await login(page, 'student01@example.test');
  await expect(page.locator('[data-exam="ex-closed"]')).toContainText('ফলের অপেক্ষা');
  await page.goto('/result.html?id=ex-closed');
  await expect(page.locator('#status')).toContainText('প্রকাশ হয়নি');
  await expect(page.locator('.review')).toHaveCount(0);
});

test('pending student only sees the waiting notice', async ({ page }) => {
  await login(page, 'student16@example.test');
  await expect(page.locator('#notice')).toContainText('অনুমোদনের অপেক্ষায়');
  await expect(page.locator('.card')).toHaveCount(0);
});

test('expired student sees access off and cannot start', async ({ page }) => {
  await login(page, 'student20@example.test');
  await expect(page.locator('#access')).toContainText('চালু নেই');
  await expect(page.locator('[data-exam="ex-live"]')).toContainText('access চালু নেই');
  await page.goto('/exam.html?id=ex-live');
  await expect(page.locator('#status')).toContainText('চালু নেই');
  await expect(page.locator('#start')).toBeHidden();
});

test('new email sign-up becomes a pending account', async ({ page }) => {
  await page.goto('/login.html');
  await page.click('text=নতুন account (Gmail না থাকলে)');
  await page.fill('#signup-form input[name=name]', 'নতুন শিক্ষার্থী (নমুনা)');
  await page.fill('#signup-form input[name=email]', `new${Date.now()}@example.test`);
  await page.fill('#signup-form input[name=password]', PW);
  await page.click('#signup-form button[type=submit]');
  await page.waitForURL('**/exams.html');
  await expect(page.locator('#notice')).toContainText('অনুমোদনের অপেক্ষায়');
  await expect(page.locator('#who')).toContainText('নতুন শিক্ষার্থী');
});
