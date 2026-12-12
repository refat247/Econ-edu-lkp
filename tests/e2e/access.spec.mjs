// Writer: Claude · model claude-opus-5-5 · 2026-12-13 02:31 Asia/Dhaka · Reason: map group ক e2e (C5 notice, C11 canonical + JSON-LD,
// C12 404 page, C14 skip link, 320px reflow and 200% zoom). Read-only: changes no data.
import { test, expect, login } from './fixtures.mjs';

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('C11 article page sets canonical, description and Article JSON-LD', async ({ page }) => {
  await page.goto('/article.html?id=art-01');
  await expect(page.locator('h1')).toContainText('চাহিদা');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'http://127.0.0.1:5055/article?id=art-01');
  const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  expect(ld['@type']).toBe('Article');
  expect(ld.headline).toContain('চাহিদা');
  expect(ld.inLanguage).toBe('bn');
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content', /চাহিদা/);
});

test('C11 home and list pages carry one clean canonical address', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'http://127.0.0.1:5055/');
  await page.goto('/articles');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', 'http://127.0.0.1:5055/articles');
  const r = await page.request.get('/robots.txt');
  expect(await r.text()).toContain('User-agent: *');
});

test('C12 unknown address shows the Bangla 404 page with a way home', async ({ page }) => {
  test.info().annotations.push({ type: 'expected-404' });
  const res = await page.goto('/no-such/page');
  expect(res.status()).toBe(404);
  await expect(page.locator('h1')).toHaveText('পাতাটি পাওয়া যায়নি');
  await page.getByRole('link', { name: 'প্রথম পাতায় যান' }).click();
  await expect(page.locator('.hero h1')).toHaveText('অর্থনীতি পাঠ');
});

for (const path of ['/index.html', '/articles.html', '/article.html?id=art-01', '/links.html', '/login.html']) {
  test(`C14 first Tab on ${path} is the skip link, Enter moves to main`, async ({ page }) => {
    await page.goto(path);
    await page.keyboard.press('Tab');
    const skip = page.locator('a.skip');
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.locator('main#main')).toBeFocused();
  });
}

test('C14 public and login pages reflow at 320px and at 200% zoom', async ({ page }) => {
  for (const path of ['/index.html', '/articles.html', '/article.html?id=art-01', '/links.html', '/login.html', '/no-such']) {
    if (path === '/no-such') test.info().annotations.push({ type: 'expected-404' });
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    await expect(page.locator('main h1').first()).toBeVisible();
    expect(await noSideways(page), `${path} at 320px`).toBeLessThanOrEqual(0);
    // 200% browser zoom on a 640px window is the same layout room as 320px; CSS zoom doubles text and boxes.
    await page.setViewportSize({ width: 640, height: 740 });
    await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
    expect(await noSideways(page), `${path} at 200%`).toBeLessThanOrEqual(0);
    await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  }
  await page.setViewportSize({ width: 360, height: 740 });
});

test('C14 student exam list, exam and result reflow at 320px and 200% zoom', async ({ page }) => {
  await login(page, 'student01@example.test');
  const ready = { '/exams.html': '[data-exam="ex-released"]', '/result.html?id=ex-released': '.review' };
  for (const path of Object.keys(ready)) {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(path);
    await expect(page.locator(ready[path]).first()).toBeVisible(); // wait for the real content, then measure
    expect(await noSideways(page), `${path} at 320px`).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width: 640, height: 740 });
    await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
    expect(await noSideways(page), `${path} at 200%`).toBeLessThanOrEqual(0);
    await page.evaluate(() => { document.documentElement.style.zoom = ''; });
  }
  await page.setViewportSize({ width: 360, height: 740 });
});

test.describe('C5 in-app browser', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36 [FBAN/EMA;FBAV/400.0]' });
  test('login page tells Messenger users to open the site in Chrome', async ({ page }) => {
    await page.goto('/login.html');
    await expect(page.locator('#inapp')).toBeVisible();
    await expect(page.locator('#inapp')).toContainText('Chrome');
  });
});

test('C5 normal Chrome does not see the in-app notice', async ({ page }) => {
  await page.goto('/login.html');
  await expect(page.locator('#inapp')).toBeHidden();
});
