// Writer: Claude · model claude-opus-5-5 · 2026-12-13 02:31 Asia/Dhaka · Reason: map group ক (C5, C11, C12, C14) unit checks
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { shouldFallbackToRedirect, isInAppBrowser } from '../../src/auth-logic.js';
import { cleanPath, canonicalUrl, articleJsonLd, buildSitemap, buildRobots } from '../../src/seo-logic.js';

describe('C5 Google sign-in fallback', () => {
  it('falls back to redirect only when the popup cannot open', () => {
    expect(shouldFallbackToRedirect('auth/popup-blocked')).toBe(true);
    expect(shouldFallbackToRedirect('auth/operation-not-supported-in-this-environment')).toBe(true);
    expect(shouldFallbackToRedirect('auth/web-storage-unsupported')).toBe(true);
    for (const c of ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/network-request-failed', '', undefined, null]) {
      expect(shouldFallbackToRedirect(c)).toBe(false);
    }
  });
  it('spots Facebook, Messenger and Instagram in-app browsers, not normal Chrome', () => {
    expect(isInAppBrowser('Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 [FBAN/EMA;FBLC/bn_IN;FBAV/400.0]')).toBe(true);
    expect(isInAppBrowser('Mozilla/5.0 (Linux; Android 12) Instagram 300.0.0')).toBe(true);
    expect(isInAppBrowser('Mozilla/5.0 (Linux; Android 14; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36')).toBe(false);
    expect(isInAppBrowser('')).toBe(false);
  });
});

describe('C11 SEO helpers', () => {
  it('makes one clean address per page', () => {
    expect(cleanPath('/index.html')).toBe('/');
    expect(cleanPath('/articles.html')).toBe('/articles');
    expect(cleanPath('/articles')).toBe('/articles');
    expect(canonicalUrl('https://x.web.app/', '/article.html', 'art-01')).toBe('https://x.web.app/article?id=art-01');
    expect(canonicalUrl('https://x.web.app', '/', undefined)).toBe('https://x.web.app/');
  });
  it('builds Article JSON-LD from the article only', () => {
    const j = articleJsonLd({ title_bn: 'চাহিদা', summary_bn: 'সার', publishedAt: '2026-12-01T00:00:00Z', body_md: 'secret' }, 'https://x.web.app/article?id=a');
    expect(j['@type']).toBe('Article');
    expect(j.inLanguage).toBe('bn');
    expect(j.datePublished).toBe('2026-12-01T00:00:00.000Z');
    expect(JSON.stringify(j)).not.toContain('secret');
  });
  it('sitemap refuses a guessed or unsafe address and skips bad ids', () => {
    expect(() => buildSitemap('http://x.web.app')).toThrow();
    expect(() => buildSitemap('')).toThrow();
    expect(() => buildSitemap('https://x.web.app/<script>')).toThrow();
    const xml = buildSitemap('https://x.web.app', [{ id: 'art-01' }, { id: 'BAD ID' }, { id: '../x' }]);
    expect(xml.match(/<url>/g)).toHaveLength(4);
    expect(xml).toContain('https://x.web.app/article?id=art-01');
    expect(buildRobots('https://x.web.app')).toContain('Sitemap: https://x.web.app/sitemap.xml');
    expect(buildRobots()).not.toContain('Sitemap');
  });
});

describe('C11/C12/C14 pages', () => {
  const dir = 'public';
  const pages = readdirSync(dir).filter((f) => f.endsWith('.html'));
  const html = (f) => readFileSync(`${dir}/${f}`, 'utf8');
  it('every page has a skip link to main as the first thing in body', () => {
    for (const f of pages) {
      const s = html(f);
      expect(s, f).toMatch(/<body>\s*<a class="skip" href="#main">/);
      expect(s, f).toContain('<main id="main"');
    }
  });
  it('public pages describe themselves; private pages ask search engines to stay out', () => {
    for (const f of ['index.html', 'articles.html', 'links.html', 'article.html']) expect(html(f), f).toMatch(/<meta name="description" content="[^"]{10,160}">/);
    for (const f of ['login.html', 'exams.html', 'exam.html', 'result.html', 'admin.html', '404.html']) expect(html(f), f).toContain('<meta name="robots" content="noindex">');
    for (const f of ['index.html', 'articles.html', 'links.html', 'article.html']) expect(html(f), f).not.toContain('noindex');
  });
  it('404 page is Bangla, links home with absolute paths, and robots.txt allows crawling', () => {
    expect(existsSync('public/404.html')).toBe(true);
    const s = html('404.html');
    expect(s).toContain('lang="bn"');
    expect(s).toContain('href="/assets/app.css"');
    expect(s).toContain('পাতাটি পাওয়া যায়নি');
    expect(readFileSync('public/robots.txt', 'utf8')).toMatch(/^User-agent: \*\nAllow: \//);
  });
  it('CSP lets the sign-in helper frame load from the site itself (redirect sign-in)', () => {
    const csp = JSON.parse(readFileSync('firebase.json', 'utf8')).hosting.headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;
    expect(csp).toMatch(/frame-src 'self' /);
    expect(csp).toContain("script-src 'self'");
  });
});
