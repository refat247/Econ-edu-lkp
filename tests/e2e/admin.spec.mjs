// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:50 Asia/Dhaka (corrected clock)
// Reason: P4 US3 acceptance on the emulator: teacher approves + records payment (paidUntil grows), publishes
// an article and a link, makes an exam with questions, releases results; non-admin is refused.
// Runs after the student project (it releases ex-closed, which the student tests expect unreleased).
import { test, expect, login } from './fixtures.mjs';

const TEACHER = 'teacher@example.test';
const atTeacherPage = '**/admin.html#*';

test('a student opening the teacher page is refused', async ({ page }) => {
  await login(page, 'student01@example.test');
  await page.goto('/admin.html');
  await expect(page.locator('#notice')).toHaveText('এই page শুধু শিক্ষকের জন্য।');
  await expect(page.locator('#tabs')).toBeHidden();
});

test('teacher approves a pending student and records a payment; the student gets access', async ({ page, browser }) => {
  await login(page, TEACHER, atTeacherPage);
  const card = page.locator('#pending-list [data-user="student17"]');
  await card.locator('select').selectOption('hsc-y2-2027');
  await card.getByRole('button', { name: 'অনুমোদন দিন' }).click();
  await expect(page.locator('#status')).toContainText('অনুমোদন দেওয়া হয়েছে');
  const row = page.locator('#student-list [data-user="student17"]');
  await expect(row).toContainText('access বন্ধ');
  await row.locator('summary').click();
  await row.locator('input[name=amount]').fill('500');
  await row.locator('input[name=ref]').fill('12345678'); // the box keeps only 4 characters
  await expect(row.locator('input[name=ref]')).toHaveValue('1234');
  await row.locator('input[name=ref]').fill('a#1!');
  await row.getByRole('button', { name: 'জমা লিখুন' }).click();
  await expect(page.locator('#status')).toContainText('শেষ ৪টি অক্ষর বা সংখ্যা');
  // P6 F5: bKash/Nagad TrxIDs have letters; lowercase is saved in capitals.
  await row.locator('input[name=ref]').fill('2h1l');
  await row.getByRole('button', { name: 'জমা লিখুন' }).click();
  await expect(page.locator('#status')).toContainText('access চলবে');
  await expect(page.locator('#student-list [data-user="student17"]')).toContainText('access চালু');

  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'bn-BD', timezoneId: 'Asia/Dhaka' });
  const p2 = await ctx.newPage();
  await login(p2, 'student17@example.test');
  await expect(p2.locator('#access')).toContainText('চালু আছে');
  await expect(p2.locator('[data-exam="ex-live"]')).toContainText('চলছে');
  await ctx.close();
});

test('teacher publishes an article and a link; the public sees them, a draft stays hidden', async ({ page }) => {
  await login(page, TEACHER, atTeacherPage);
  await page.getByRole('button', { name: 'লেখা ও লিংক' }).click();
  await page.getByRole('button', { name: 'নতুন লেখা' }).click();
  const f = page.locator('#article-form');
  await f.locator('[name=title]').fill('Opportunity Cost নমুনা');
  await f.locator('[name=summary]').fill('সুযোগ ব্যয়ের নমুনা লেখা');
  await f.locator('[name=body]').fill('## সুযোগ ব্যয়\n\n- প্রথম\n- দ্বিতীয়');
  await f.locator('[name=status]').selectOption('published');
  await page.getByRole('button', { name: 'কেমন দেখাবে' }).click();
  await expect(page.locator('#article-preview li')).toHaveCount(2);
  await f.getByRole('button', { name: 'রাখুন' }).click();
  await expect(page.locator('#status')).toContainText('লেখা প্রকাশ হয়েছে');

  await page.getByRole('button', { name: 'নতুন লেখা' }).click();
  await f.locator('[name=title]').fill('Secret Draft নমুনা');
  await f.getByRole('button', { name: 'রাখুন' }).click();
  await expect(page.locator('#status')).toContainText('খসড়া রাখা হয়েছে');

  await page.getByRole('button', { name: 'নতুন লিংক' }).click();
  const lf = page.locator('#link-form');
  await lf.locator('[name=title]').fill('নমুনা ভিডিও ক্লাস');
  await lf.locator('[name=url]').fill('http://www.youtube.com/watch?v=EXAMPLE');
  await lf.getByRole('button', { name: 'রাখুন' }).click();
  await expect(page.locator('#status')).toContainText('https://');
  await lf.locator('[name=url]').fill('https://www.youtube.com/watch?v=EXAMPLE9999');
  await lf.getByRole('button', { name: 'রাখুন' }).click();
  await expect(page.locator('#status')).toContainText('লিংক রাখা হয়েছে');

  await page.goto('/articles.html');
  await expect(page.locator('[data-article="art-opportunity-cost"]')).toHaveCount(1);
  await expect(page.locator('#article-list')).not.toContainText('Secret Draft');
  await page.goto('/links.html');
  await expect(page.locator('#link-list')).toContainText('নমুনা ভিডিও ক্লাস');
});

test('teacher makes a live exam for HSC 1st year; a paid 1st-year student sees its questions', async ({ page, browser }) => {
  await login(page, TEACHER, atTeacherPage);
  await page.getByRole('button', { name: 'পরীক্ষা', exact: true }).click();
  await page.getByRole('button', { name: 'নতুন পরীক্ষা' }).click();
  const f = page.locator('#exam-form');
  await f.locator('[name=title]').fill('নমুনা ক্লাস টেস্ট');
  await f.locator('input[value="hsc-y1-2028"]').check();
  // datetime-local values must be in the browser's clock (Asia/Dhaka here), so build them inside the page.
  const [start, end] = await page.evaluate(() => {
    const v = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    return [v(new Date(Date.now() - 5 * 60000)), v(new Date(Date.now() + 60 * 60000))];
  });
  await f.locator('[name=start]').fill(start);
  await f.locator('[name=end]').fill(end);
  await f.locator('[name=duration]').fill('15');
  await f.locator('[name=status]').selectOption('scheduled');
  await f.getByRole('button', { name: 'পরীক্ষা রাখুন' }).click();
  await expect(page.locator('#status')).toContainText('প্রশ্ন ১');
  for (const [i, stem] of ['প্রথম নমুনা প্রশ্ন', 'দ্বিতীয় নমুনা প্রশ্ন'].entries()) {
    if (i) await page.getByRole('button', { name: 'আরেকটি প্রশ্ন' }).click();
    const q = f.locator('.qedit').nth(i);
    await q.locator('[name=stem]').fill(stem);
    for (let k = 0; k < 4; k++) await q.locator(`[name=opt${k}]`).fill(`উত্তর ${k + 1}`);
    await q.locator('input[type=radio]').nth(i).check();
  }
  await f.getByRole('button', { name: 'পরীক্ষা রাখুন' }).click();
  await expect(page.locator('#status')).toContainText('পরীক্ষা নির্ধারিত হয়েছে');
  const made = page.locator('#admin-exams .card', { hasText: 'নমুনা ক্লাস টেস্ট' });
  await expect(made).toContainText('চলছে');
  await expect(made.getByRole('button', { name: 'নম্বর দিয়ে ফল প্রকাশ' })).toHaveCount(0);

  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'bn-BD', timezoneId: 'Asia/Dhaka' });
  const p2 = await ctx.newPage();
  await login(p2, 'student14@example.test');
  const card = p2.locator('#exam-list .card', { hasText: 'নমুনা ক্লাস টেস্ট' });
  await card.getByRole('link', { name: 'পরীক্ষা দিন' }).click();
  await p2.click('#start');
  await expect(p2.locator('.question')).toHaveCount(2);
  await ctx.close();
});

test('teacher releases a closed exam; scores are written and a student sees theirs', async ({ page, browser }) => {
  await login(page, TEACHER, atTeacherPage);
  await page.getByRole('button', { name: 'পরীক্ষা', exact: true }).click();
  const card = page.locator('[data-exam="ex-closed"]');
  await card.getByRole('button', { name: 'নম্বর দিয়ে ফল প্রকাশ' }).click();
  await expect(page.locator('#status')).toContainText('১০ জনের নম্বর দেওয়া হয়েছে');
  await expect(page.locator('[data-exam="ex-closed"]')).toContainText('ফল প্রকাশিত');
  await expect(page.locator('[data-exam="ex-closed"] [data-testid=exam-stats]')).toContainText('১০ জন');

  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, locale: 'bn-BD', timezoneId: 'Asia/Dhaka' });
  const p2 = await ctx.newPage();
  await login(p2, 'student01@example.test');
  await p2.goto('/result.html?id=ex-closed');
  await expect(p2.getByTestId('my-score')).toHaveText(/^[০-৯]+ \/ ১০$/);
  await expect(p2.getByTestId('batch-avg')).toContainText('১০ জন');
  await ctx.close();
});
