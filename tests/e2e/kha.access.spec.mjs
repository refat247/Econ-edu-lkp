// Writer: Claude · model claude-opus-5-5 · 2026-12-14 03:52 Asia/Dhaka · Reason: group খ checks for QUALITY_RUBRIC v1.0
// (frozen 2026-12-14 03:47): C1 result labels in words, B1 360px on all 9 pages, B3 serif headings + sans body from this
// site only, B4 line-height, B5 one digit style per page, D5 no outside font or script. Read-only: changes no data.
// The file name ends in access.spec.mjs so the existing 'access' project runs it last (no Playwright config change).
import { test, expect, login } from './fixtures.mjs';

const VERDICTS = ['সঠিক', 'ভুল', 'উত্তর দেওয়া হয়নি'];

test('C1 result page says সঠিক / ভুল / উত্তর দেওয়া হয়নি for each question, in words', async ({ page }) => {
  await login(page, 'student01@example.test');
  await page.goto('/result.html?id=ex-released');
  const items = page.locator('.review');
  await expect(items).toHaveCount(10);
  const tags = await items.evaluateAll((lis) => lis.map((li) => ({
    state: li.dataset.state, text: li.querySelector('[data-testid=verdict]')?.textContent?.trim() || '' })));
  const want = { ok: 'সঠিক', wrong: 'ভুল', none: 'উত্তর দেওয়া হয়নি' };
  for (const t of tags) expect(t.text, `question in state ${t.state} must say its state in words`).toBe(want[t.state]);
  // the synthetic student01 left question ১০ blank, and the seed gives both right and wrong answers
  const seen = new Set(tags.map((t) => t.text));
  for (const v of VERDICTS) expect(seen.has(v), `label "${v}" shown`).toBe(true);
  await expect(items.last()).toContainText('আপনার উত্তর: উত্তর দেওয়া হয়নি');
});

// 9 pages, in three groups so each group gets its own fresh browser (no sign-out step needed)
const GROUPS = {
  public: { pages: [['/index.html', 'h1'], ['/articles.html', '.card'], ['/article.html?id=art-01', '.prose'], ['/links.html', '.card'], ['/login.html', '#login-form']] },
  student: { who: 'student01@example.test', pages: [['/exams.html', '[data-exam="ex-released"]'], ['/exam.html?id=ex-live', '#start'], ['/result.html?id=ex-released', '.review']] },
  teacher: { who: 'teacher@example.test', landing: '**/admin.html#*', pages: [['/admin.html', 'h1']] },
};

for (const [name, g] of Object.entries(GROUPS)) {
  test(`B1 B3 B4 B5 D5 on the ${name} pages at 360px`, async ({ page }) => {
    const outside = [];
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (!['127.0.0.1', 'localhost'].includes(u.hostname)) outside.push(`${r.resourceType()} ${u.host}`);
    });
    if (g.who) await login(page, g.who, g.landing);
    for (const [path, ready] of g.pages) {
      await page.goto(path);
      await page.locator(ready).first().waitFor();
      await page.waitForTimeout(300);
      await page.evaluate(() => document.fonts.ready);
      const r = await page.evaluate(() => {
        const h = document.querySelector('h1') || document.querySelector('h2');
        const body = getComputedStyle(document.body);
        const text = document.body.innerText;
        return {
          width: document.documentElement.scrollWidth,
          hFont: h ? getComputedStyle(h).fontFamily : '',
          serifLoaded: [...document.fonts].some((f) => /Noto Serif Bengali/.test(f.family) && f.status === 'loaded'),
          bodyFont: body.fontFamily,
          lineHeight: parseFloat(body.lineHeight) / parseFloat(body.fontSize),
          // a number shown to the reader; an email address or web address is copied as written, so it is not counted
          latin: [...new Set(text.match(/[^\s]*[0-9][^\s]*/g) || [])].filter((t) => !/@|:\/\/|^www\./.test(t)).slice(0, 5),
          bn: (text.match(/[০-৯]/g) || []).length,
        };
      });
      expect(r.width, `${path} B1 width`).toBeLessThanOrEqual(360);
      expect(r.hFont, `${path} B3 heading font`).toMatch(/^"?Noto Serif Bengali"?,\s*"?Noto Sans Bengali/);
      expect(r.serifLoaded, `${path} B3 serif file loaded from this site`).toBe(true);
      expect(r.bodyFont, `${path} B3 body font`).toMatch(/^"?Noto Sans Bengali/);
      expect(r.lineHeight, `${path} B4 line-height`).toBeGreaterThanOrEqual(1.65);
      expect(r.latin.length === 0 || r.bn === 0, `${path} B5 one digit style; latin digits in: ${r.latin.join(' | ')}`).toBe(true);
    }
    expect(outside, 'D5 nothing loaded from outside this site and the local emulators').toEqual([]);
  });
}

// Group খ C10 (Claude · claude-opus-5-5 · 2026-12-14 04:20 Asia/Dhaka): the unslop signature and the score bar are really there.
test('C10 page title carries the demand-supply underline; result shows own score as a bar', async ({ page }) => {
  await page.goto('/index.html');
  const mask = await page.evaluate(() => {
    const st = getComputedStyle(document.querySelector('h1'), '::after');
    return st.maskImage || st.webkitMaskImage;
  });
  expect(mask).toContain('/assets/underline.svg');
  const svg = await page.request.get('/assets/underline.svg');
  expect(svg.status()).toBe(200);
  expect(svg.headers()['content-type']).toContain('image/svg+xml'); // a mask only draws an image served as SVG
  await login(page, 'student01@example.test');
  await page.goto('/result.html?id=ex-released');
  const bar = page.getByTestId('score-bar');
  await expect(bar).toHaveAttribute('max', '10');
  const shown = await page.getByTestId('my-score').textContent();
  const bn = '০১২৩৪৫৬৭৮৯';
  const score = Number([...shown.split('/')[0].trim()].map((c) => bn.indexOf(c)).join(''));
  await expect(bar).toHaveAttribute('value', String(score));
});

// Notebook look (Claude · claude-opus-5-5 · 2026-12-14 05:00 Asia/Dhaka; owner picked "খাতার পাতা" 04:55):
// ruled paper, red margin line, red-pen marks drawn from the self-hosted Atma font, a mark beside each result question.
test('notebook look: ruled page, margin line, red-pen marks on the result page', async ({ page }) => {
  await page.goto('/index.html');
  const home = await page.evaluate(() => ({
    bg: getComputedStyle(document.body).backgroundImage,
    margin: getComputedStyle(document.querySelector('main'), '::before').backgroundColor,
    note: getComputedStyle(document.querySelector('.pen-note')).fontFamily,
  }));
  expect(home.bg).toContain('repeating-linear-gradient');
  expect(home.margin).toBe('rgb(226, 154, 154)');
  expect(home.note).toMatch(/^"?Atma/);
  await login(page, 'student01@example.test');
  await page.goto('/result.html?id=ex-released');
  await page.getByTestId('verdict').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  const marks = await page.evaluate(() => [...document.querySelectorAll('#review li')].map((li) =>
    [li.dataset.state, getComputedStyle(li, '::before').content]));
  const want = { ok: '"✓"', wrong: '"✗"', none: '"–"' };
  expect(marks.length).toBe(10);
  for (const [state, mark] of marks) expect(mark, state).toBe(want[state]);
  expect(await page.evaluate(() => document.fonts.check('700 24px Atma', '✓ ৭'))).toBe(true);
});
