// Writer: Claude · model claude-opus-5-5 · 2026-12-14 04:11 Asia/Dhaka · Reason: group খ C9 — a teacher form with mistakes shows a
// summary box at the top of the form; each line moves to its field. Owner said "শুরু করো" for C9/C10 (2026-12-14 04:09).
// Only invalid forms are sent, so nothing is written. File name ends in admin.spec.mjs, so the existing 'admin' project runs it.
import { test, expect, login } from './fixtures.mjs';

const TEACHER = 'teacher@example.test';

test('C9 exam form with mistakes shows an error summary that leads to each field', async ({ page }) => {
  await login(page, TEACHER, '**/admin.html#*');
  await page.getByRole('button', { name: 'পরীক্ষা', exact: true }).click();
  await page.getByRole('button', { name: 'নতুন পরীক্ষা' }).click();
  const f = page.locator('#exam-form');
  await f.getByRole('button', { name: 'পরীক্ষা রাখুন' }).click();
  const box = f.getByTestId('error-summary');
  await expect(box).toBeVisible();
  await expect(box).toBeFocused();
  await expect(box.locator('h3')).toHaveText(/^[০-৯]+টি জিনিস ঠিক করুন$/);
  await expect(box).toContainText('পরীক্ষার নাম দিন');
  await expect(box).toContainText('অন্তত একটি batch');
  await expect(f.locator('[name=title]')).toHaveAttribute('aria-invalid', 'true');
  await box.getByRole('button', { name: 'পরীক্ষার নাম দিন' }).click();
  await expect(f.locator('[name=title]')).toBeFocused();
  // fixing the name removes that line on the next try, and only one summary is shown
  await f.locator('[name=title]').fill('নমুনা পরীক্ষা');
  await f.getByRole('button', { name: 'পরীক্ষা রাখুন' }).click();
  await expect(f.getByTestId('error-summary')).toHaveCount(1);
  await expect(f.getByTestId('error-summary')).not.toContainText('পরীক্ষার নাম দিন');
  await expect(f.locator('[name=title]')).not.toHaveAttribute('aria-invalid', 'true');
  // cancel and reopen: the old summary is gone
  await f.getByRole('button', { name: 'বাতিল' }).click();
  await page.getByRole('button', { name: 'নতুন পরীক্ষা' }).click();
  await expect(f.getByTestId('error-summary')).toHaveCount(0);
});

test('C9 link form with a bad address points to the address field', async ({ page }) => {
  await login(page, TEACHER, '**/admin.html#*');
  await page.getByRole('button', { name: 'লেখা ও লিংক' }).click();
  await page.getByRole('button', { name: 'নতুন লিংক' }).click();
  const f = page.locator('#link-form');
  await f.locator('[name=title]').fill('নমুনা লিংক');
  await f.locator('[name=url]').fill('http://example.test/x');
  await f.getByRole('button', { name: 'রাখুন' }).click();
  const box = f.getByTestId('error-summary');
  await expect(box).toContainText('https://');
  await box.getByRole('button').first().click();
  await expect(f.locator('[name=url]')).toBeFocused();
});
