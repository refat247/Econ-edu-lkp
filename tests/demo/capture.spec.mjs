// Writer: Claude · model claude-opus-5-5 · 2026-12-13 01:29 Asia/Dhaka · Reason: demo walkthrough screenshots
// (synthetic emulator data only) for the owner, who has no teacher Gmail yet. Not part of the test suite.
import { test } from '@playwright/test';
const PW = 'synthetic-only-123';
const OUT = process.env.DEMO_OUT || 'demo-shots';
const shot = (page, name) => page.screenshot({ path: `${OUT}/${name}.png` });
const full = (page, name) => page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
async function login(page, email) {
  await page.goto('/login.html');
  await page.fill('#login-form input[name=email]', email);
  await page.fill('#login-form input[name=password]', PW);
  await page.click('#login-form button[type=submit]');
  for (let i = 0; ; i += 1) { try { await page.waitForURL(/exams|admin/); return; } catch (e) { if (i >= 2) throw e; } }
}
test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept()); });
test.use({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });

test('public', async ({ page }) => {
  await page.goto('/'); await page.waitForTimeout(800); await shot(page, 'p1-home');
  await page.goto('/articles.html'); await page.waitForSelector('[data-article]'); await page.waitForTimeout(400); await shot(page, 'p2-articles');
  await page.goto('/article.html?id=art-01'); await page.waitForTimeout(1000); await shot(page, 'p3-article');
  await page.goto('/links.html'); await page.waitForTimeout(1000); await shot(page, 'p4-links');
  await page.goto('/login.html'); await page.waitForTimeout(500); await shot(page, 'p5-login');
});

test('student', async ({ page }) => {
  await login(page, 'student03@example.test');
  await page.waitForSelector('[data-exam]'); await page.waitForTimeout(500); await shot(page, 's1-exams');
  await page.locator('[data-exam="ex-live"]').getByRole('link', { name: 'পরীক্ষা দিন' }).click();
  await page.waitForTimeout(600); await shot(page, 's2-exam-start');
  await page.click('#start');
  await page.waitForSelector('.question');
  const qs = page.locator('.question');
  for (let i = 0; i < 3; i++) await qs.nth(i).locator('.option').nth((i + 1) % 4).click();
  await page.waitForTimeout(3200); await shot(page, 's3-exam-running');
  await page.click('#submit'); await page.waitForSelector('#done-text'); await page.waitForTimeout(400); await shot(page, 's4-submitted');
  await page.goto('/exams.html'); await page.waitForSelector('[data-exam]');
  await page.locator('[data-exam="ex-released"]').getByRole('link', { name: 'ফল দেখুন' }).click();
  await page.waitForSelector('.review'); await page.waitForTimeout(400); await shot(page, 's5-result');
  await page.evaluate(() => window.scrollBy(0, 520)); await page.waitForTimeout(300); await shot(page, 's6-review');
});

test('pending', async ({ page }) => {
  await login(page, 'student16@example.test'); await page.waitForTimeout(800); await shot(page, 's7-pending');
});

test('teacher', async ({ page }) => {
  await login(page, 'teacher@example.test');
  await page.goto('/admin.html'); await page.waitForSelector('#tabs:not([hidden])'); await page.waitForTimeout(800);
  await shot(page, 't1-students');
  await page.evaluate(() => window.scrollBy(0, 600)); await page.waitForTimeout(300); await shot(page, 't2-students-more');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole('button', { name: 'লেখা ও লিংক' }).click(); await page.waitForTimeout(800); await shot(page, 't3-content');
  await page.getByRole('button', { name: 'নতুন লেখা' }).click(); await page.waitForTimeout(500); await shot(page, 't4-new-article');
  await page.getByRole('button', { name: 'পরীক্ষা', exact: true }).click(); await page.waitForTimeout(800); await shot(page, 't5-exams');
  await page.getByRole('button', { name: 'নতুন পরীক্ষা' }).click(); await page.waitForTimeout(500); await shot(page, 't6-new-exam');
});
