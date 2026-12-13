// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:55 Asia/Dhaka (corrected clock)
// Reason: P5 check — every text/background colour pair in app.css (light and dark) meets WCAG AA 4.5:1,
// and the font files the CSS points to exist in public/fonts.
import { readFileSync, existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const css = readFileSync('public/assets/app.css', 'utf8');
function vars(block) {
  return Object.fromEntries([...block.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
}
const light = vars(css.match(/:root\s*\{([^}]*)\}/)[1]);
const dark = { ...light, ...vars(css.match(/prefers-color-scheme: dark\)\s*\{\s*:root\s*\{([^}]*)\}/)[1]) };

function lum(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// [text, background] pairs that the CSS actually uses
const pairs = [
  ['ink', 'paper'], ['ink', 'surface'], ['muted', 'paper'], ['muted', 'surface'], ['accent', 'paper'], ['accent', 'surface'],
  ['accent-ink', 'accent'], ['accent', 'accent-soft'], ['ink', 'accent-soft'], ['ok', 'ok-soft'], ['warn', 'warn-soft'],
  ['bad', 'bad-soft'], ['bad', 'surface'], ['ink', 'info-soft'], ['muted', 'accent-soft'],
  // group খ (Claude · claude-opus-5-5 · 2026-12-14 03:51 Asia/Dhaka): grey 'not answered' tag, ok tag on its soft fill
  ['past', 'past-soft'], ['past', 'surface'], ['ok', 'surface'], ['ink', 'bad-soft'],
  // notebook look (2026-12-14 04:57 Asia/Dhaka): red pen on paper and on white, ticks on paper
  ['pen', 'paper'], ['pen', 'surface'], ['ok', 'paper'], ['past', 'paper'],
];

describe('colour contrast (WCAG AA 4.5:1)', () => {
  for (const [name, theme] of [['light', light], ['dark', dark]]) {
    for (const [fg, bg] of pairs) {
      it(`${name}: ${fg} on ${bg}`, () => {
        expect(theme[fg], `missing --${fg}`).toBeTruthy();
        expect(ratio(theme[fg], theme[bg])).toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});

describe('self-hosted font files', () => {
  it('every url() in app.css exists under public/', () => {
    const urls = [...css.matchAll(/url\(\.\.\/([^)]+)\)/g)].map((m) => m[1]);
    expect(urls.length).toBe(12); // 6 sans + 2 serif (group খ) + 4 Atma (notebook look, 2026-12-14)
    for (const u of urls) expect(existsSync(`public/${u}`), u).toBe(true);
  });
  it('licence file ships with the fonts', () => {
    expect(readFileSync('public/fonts/OFL-LICENSE.txt', 'utf8')).toMatch(/SIL OPEN FONT LICENSE/i);
    expect(readFileSync('public/fonts/OFL-LICENSE-noto-serif-bengali.txt', 'utf8')).toMatch(/SIL OPEN FONT LICENSE/i);
    expect(readFileSync('public/fonts/OFL-LICENSE-atma.txt', 'utf8')).toMatch(/SIL OPEN FONT LICENSE/i);
  });
});
