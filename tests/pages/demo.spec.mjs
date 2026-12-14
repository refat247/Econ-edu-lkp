// Writer: Claude · model claude-opus-5-5 · 2026-12-14 05:50 Asia/Dhaka
// Reason: the GitHub Pages demo must show the synthetic articles and links, keep Firebase pages locked,
// be noindex everywhere, fit a 360px phone and never call Firebase.
import { test, expect } from '@playwright/test';

const firebaseCalls = [];
test.beforeEach(async ({ page }) => {
  page.on('request', (r) => { if (/googleapis\.com|firebaseio|firebaseapp/.test(r.url())) firebaseCalls.push(r.url()); });
});
test.afterAll(() => expect(firebaseCalls, 'demo must not call Firebase').toEqual([]));

const noOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('home shows the 3 newest sample articles and the demo banner', async ({ page }) => {
  await page.goto('index.html');
  await expect(page.locator('#latest li.card')).toHaveCount(3);
  await expect(page.locator('[data-demo-banner]')).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
  expect(await noOverflow(page)).toBe(true);
});

test('article list, filter and one article open', async ({ page }) => {
  await page.goto('articles.html');
  await expect(page.locator('#article-list li.card')).toHaveCount(10);
  await page.locator('#article-list li.card a').first().click();
  await expect(page.getByTestId('article-body')).toContainText('নমুনা');
  await page.goto('article.html?id=art-11'); // a draft: not in the demo
  await expect(page.locator('h1')).toHaveText('লেখাটি পাওয়া যায়নি');
});

test('links page shows only published sample links', async ({ page }) => {
  await page.goto('links.html');
  await expect(page.locator('main a[href^="https://"]')).toHaveCount(13);
});

for (const p of ['login.html', 'exams.html', 'exam.html?id=ex-live', 'result.html', 'admin.html']) {
  test(`${p} shows the not-on-yet notice`, async ({ page }) => {
    await page.goto(p);
    await expect(page.locator('main[data-demo-locked="true"] h1')).toHaveText('এই অংশ এখনো চালু হয়নি');
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    expect(await noOverflow(page)).toBe(true);
  });
}

test('unknown address shows the Bangla 404 with working links', async ({ page }) => {
  const r = await page.goto('no-such-page');
  expect(r.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('পাতাটি পাওয়া যায়নি');
  await page.getByRole('link', { name: 'সব লেখা' }).click();
  await expect(page.locator('#article-list li.card')).toHaveCount(10);
});
