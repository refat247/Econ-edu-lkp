// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:50 Asia/Dhaka (corrected clock)
// Reason: P3 US2 acceptance on the emulator: public pages without login, list → article ≤ 2 Firestore reads,
// drafts hidden, only https links shown.
import { test, expect } from './fixtures.mjs';

// Each Firestore Lite read is one REST call to the emulator's documents API.
function countReads(page) {
  const n = { reads: 0 };
  page.on('request', (r) => { if (r.url().includes('/databases/(default)/documents')) n.reads += 1; });
  return n;
}

test('home shows the newest articles without login', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#latest .card')).toHaveCount(3);
});

test('article list then one article costs at most 2 reads', async ({ page }) => {
  const c = countReads(page);
  await page.goto('/articles.html');
  await expect(page.locator('#article-list .card')).toHaveCount(10);
  await expect(page.locator('#count')).toHaveText('১০টি লেখা');
  await page.getByRole('button', { name: 'অনার্স' }).click();
  await expect(page.locator('#article-list .card')).toHaveCount(4);
  await page.getByRole('button', { name: 'এইচএসসি' }).click();
  await expect(page.locator('#article-list .card')).toHaveCount(6);
  await page.locator('[data-article="art-01"] a').click();
  await expect(page.locator('h1')).toContainText('চাহিদা ও চাহিদা বিধি');
  const body = page.getByTestId('article-body');
  await expect(body.locator('h2')).toHaveCount(1);
  await expect(body.locator('li')).toHaveCount(2);
  await expect(body.locator('strong')).toHaveText('নমুনা');
  await expect(body.locator('a')).toHaveAttribute('href', 'https://example.com/econ');
  await expect(body.locator('a')).toHaveAttribute('rel', 'noopener noreferrer');
  expect(c.reads, 'Firestore reads for list + article').toBeLessThanOrEqual(2);
});

test('draft article is hidden from the list and by direct address', async ({ page }) => {
  test.info().annotations.push({ type: 'expected-403', description: 'rules refuse the draft read' });
  await page.goto('/articles.html');
  await expect(page.locator('[data-article="art-11"]')).toHaveCount(0);
  await page.goto('/article.html?id=art-11');
  await expect(page.locator('h1')).toHaveText('লেখাটি পাওয়া যায়নি');
  await page.goto('/article.html?id=../users/x');
  await expect(page.locator('h1')).toHaveText('লেখাটি পাওয়া যায়নি');
});

test('links page shows only published https links that open in a new tab', async ({ page }) => {
  const c = countReads(page);
  await page.goto('/links.html');
  const links = page.locator('#link-list .card a');
  await expect(links).toHaveCount(13);
  for (const a of await links.all()) {
    expect(await a.getAttribute('href')).toMatch(/^https:\/\//);
    expect(await a.getAttribute('target')).toBe('_blank');
    expect(await a.getAttribute('rel')).toBe('noopener noreferrer');
  }
  await expect(page.locator('[data-link="link-14"], [data-link="link-15"]')).toHaveCount(0);
  await expect(page.locator('.badge.yt').first()).toHaveText('YouTube ভিডিও');
  expect(c.reads).toBe(1);
});

// P5 (Writer: Claude · claude-opus-5-5 · 2026-12-12 23:55 Asia/Dhaka, corrected clock): the Bangla font comes from this site, not Google Fonts,
// and the dark theme keeps the page readable at phone size.
test('Bangla font is self-hosted and used for Bangla text', async ({ page }) => {
  const fontHosts = [];
  page.on('request', (r) => { if (r.resourceType() === 'font') fontHosts.push(new URL(r.url()).host); });
  await page.goto('/');
  await expect(page.locator('#latest .card')).toHaveCount(3);
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check('600 17px "Noto Sans Bengali"', 'অর্থনীতি'));
  expect(ok, 'Noto Sans Bengali loaded for Bangla').toBe(true);
  expect(fontHosts.length, 'at least one font file requested').toBeGreaterThan(0);
  expect(fontHosts.every((h) => h === '127.0.0.1:5055'), `fonts only from this site: ${fontHosts}`).toBe(true);
});

test('dark theme: home and article stay readable', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/article.html?id=art-01');
  await expect(page.locator('h1')).toContainText('চাহিদা ও চাহিদা বিধি');
  const [fg, bg] = await page.evaluate(() => {
    const s = getComputedStyle(document.body);
    return [s.color, s.backgroundColor];
  });
  expect(bg).toBe('rgb(20, 24, 29)'); // notebook dark paper #14181d (2026-12-14 04:57 Asia/Dhaka)
  expect(fg).toBe('rgb(232, 236, 233)');
});
