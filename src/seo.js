// Writer: Claude · model claude-opus-5-5 · 2026-12-13 02:29 Asia/Dhaka · Reason: map C11. Browser side: canonical link and article JSON-LD.
import { canonicalUrl, articleJsonLd } from './seo-logic.js';

function headEl(selector, make) {
  let n = document.head.querySelector(selector);
  if (!n) { n = make(); document.head.append(n); }
  return n;
}

export function setCanonical(id) {
  const url = canonicalUrl(location.origin, location.pathname, id);
  headEl('link[rel=canonical]', () => Object.assign(document.createElement('link'), { rel: 'canonical' })).href = url;
  return url;
}

export function setDescription(text) {
  if (!text) return;
  headEl('meta[name=description]', () => Object.assign(document.createElement('meta'), { name: 'description' })).content = String(text).slice(0, 160);
}

// JSON-LD is a data block, not a script that runs, so the CSP script-src 'self' rule does not stop it.
export function setArticleJsonLd(a, url) {
  const n = headEl('script[type="application/ld+json"]', () => Object.assign(document.createElement('script'), { type: 'application/ld+json' }));
  n.textContent = JSON.stringify(articleJsonLd(a, url));
}
