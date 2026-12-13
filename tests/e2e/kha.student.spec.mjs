// Writer: Claude · model claude-opus-5-5 · 2026-12-14 03:52 Asia/Dhaka · Reason: QUALITY_RUBRIC v1.0 C4 — before a student
// submits with questions left blank, the page warns with the number of blank questions. The file name ends in
// student.spec.mjs so the existing 'student' project runs it (no Playwright config change). Uses synthetic student07 only.
import { test, expect, login } from './fixtures.mjs';

test('C4 submitting with blank questions first warns with the count', async ({ page }) => {
  const asked = [];
  page.on('dialog', (d) => asked.push(d.message())); // the shared fixture accepts the dialog
  await login(page, 'student07@example.test');
  await page.locator('[data-exam="ex-live"]').getByRole('link', { name: 'পরীক্ষা দিন' }).click();
  await page.click('#start');
  await expect(page.locator('.question')).toHaveCount(10);
  const qs = page.locator('.question');
  for (let i = 0; i < 2; i++) await qs.nth(i).locator('.option').first().click();
  await expect(page.locator('#answered')).toContainText('২ / ১০');
  await page.click('#submit');
  await expect(page.locator('#done-text')).toContainText('জমা হয়েছে');
  expect(asked, 'one warning before submit').toHaveLength(1);
  expect(asked[0]).toContain('৮টি প্রশ্নের');
});
