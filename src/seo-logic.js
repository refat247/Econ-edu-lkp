// Writer: Claude · model claude-opus-5-5 · 2026-12-13 02:29 Asia/Dhaka · Reason: map C11 SEO basics (donor idea: own Ajoy site robots/sitemap/JSON-LD @4b7cca3; Hub 04 SEO step)
// Pure helpers, unit-tested. The site's address is never hard-coded: pages use their own origin,
// and the sitemap script needs SITE_ORIGIN at launch time.

// Clean public path for a page: cleanUrls serves /articles and /articles.html; Google should see one.
export function cleanPath(pathname) {
  let p = String(pathname || '/').replace(/\.html$/, '');
  if (p === '/index' || p === '') p = '/';
  return p;
}

export function canonicalUrl(origin, pathname, id) {
  const base = String(origin).replace(/\/+$/, '') + cleanPath(pathname);
  return id ? `${base}?id=${encodeURIComponent(id)}` : base;
}

function iso(d) {
  const t = d instanceof Date ? d : (d && typeof d.toDate === 'function' ? d.toDate() : (d ? new Date(d) : null));
  return t && !Number.isNaN(t.getTime()) ? t.toISOString() : undefined;
}

// schema.org Article for one published article; only facts the page already shows.
export function articleJsonLd(a, url) {
  const out = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: String(a.title_bn || '').slice(0, 110),
    inLanguage: 'bn',
    mainEntityOfPage: url,
  };
  if (a.summary_bn) out.description = String(a.summary_bn).slice(0, 300);
  const pub = iso(a.publishedAt); if (pub) out.datePublished = pub;
  const upd = iso(a.updatedAt); if (upd) out.dateModified = upd;
  return out;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Sitemap: the three public list pages + every published article in the articles index.
export function buildSitemap(origin, articles = []) {
  const o = String(origin).replace(/\/+$/, '');
  if (!/^https:\/\/[a-z0-9.-]+$/i.test(o)) throw new Error('SITE_ORIGIN must look like https://name.web.app');
  const urls = ['/', '/articles', '/links'].map((p) => ({ loc: o + p }));
  for (const a of articles) {
    if (!/^[a-z0-9-]{1,80}$/.test(a.id || '')) continue;
    urls.push({ loc: canonicalUrl(o, '/article', a.id), lastmod: iso(a.publishedAt) });
  }
  const body = urls.map((u) => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod.slice(0, 10)}</lastmod>` : ''}</url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function buildRobots(origin) {
  const lines = ['User-agent: *', 'Allow: /'];
  if (origin) lines.push(`Sitemap: ${String(origin).replace(/\/+$/, '')}/sitemap.xml`);
  return lines.join('\n') + '\n';
}
