// Writer: Claude · model claude-opus-5-5 · 2026-12-14 05:47 Asia/Dhaka
// Reason: owner asked (05:44) for GitHub hosting "for now". Builds a static demo into _site/ for GitHub Pages:
// public pages read SYNTHETIC JSON (seed/data.mjs), login/exam/teacher pages show a "not on yet" notice,
// every page is noindex, and nothing talks to Firebase. The Firebase build (npm run build) is unchanged.
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildSeed } from '../seed/data.mjs';

const out = process.argv[2] || '_site';
const base = (process.env.PAGES_BASE || '/').replace(/\/?$/, '/'); // e.g. /Econ-edu-lkp/
rmSync(out, { recursive: true, force: true });

// 1. Static files (HTML, CSS, fonts), without the Firebase build's own JS.
cpSync('public', out, { recursive: true, filter: (src) => !/[\\/]assets[\\/].*\.(js|map)$/.test(src) && !src.endsWith('sitemap.xml') });

// 2. Synthetic data: only what the live site would show to a visitor (published items).
const seed = buildSeed(new Date());
const dataDir = join(out, 'demo-data');
mkdirSync(join(dataDir, 'articles'), { recursive: true });
for (const name of ['articles', 'links']) writeFileSync(join(dataDir, `index-${name}.json`), JSON.stringify({ items: seed.siteIndex[name].items }));
let published = 0;
for (const [id, a] of Object.entries(seed.articles)) {
  if (a.status !== 'published') continue;
  writeFileSync(join(dataDir, 'articles', `${id}.json`), JSON.stringify(a));
  published++;
}

// 3. JS: public pages as normal (demo flag on); Firebase-only pages get the notice instead.
const locked = 'src/demo-locked.js';
await build({
  entryPoints: {
    home: 'src/home.js', articles: 'src/articles.js', article: 'src/article.js', links: 'src/links.js',
    login: locked, exams: locked, exam: locked, result: locked, admin: locked,
  },
  bundle: true, format: 'esm', splitting: true, minify: true, target: 'es2020',
  outdir: join(out, 'assets'), chunkNames: 'chunk-[hash]', define: { __DEMO__: 'true' }, logLevel: 'warning',
});

// 4. HTML: keep search engines away from the demo, label it, and fix the 404 page for a sub-folder address.
const banner = '<p class="notice" data-kind="warn" data-demo-banner>এটি নমুনা (demo) site। সব লেখা ও লিংক বানানো উদাহরণ। Login ও পরীক্ষা এখনো চালু নেই।</p>';
for (const f of readdirSync(out).filter((n) => n.endsWith('.html'))) {
  const p = join(out, f);
  let html = readFileSync(p, 'utf8');
  if (!html.includes('name="robots"')) html = html.replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"');
  html = html.replace(/(<main id="main"[^>]*>)/, `$1\n${banner}`);
  if (f === '404.html') {
    html = html.replaceAll('href="/assets/', `href="${base}assets/`)
      .replaceAll('href="/favicon.svg"', `href="${base}favicon.svg"`)
      .replaceAll('href="/articles"', `href="${base}articles.html"`)
      .replaceAll('href="/links"', `href="${base}links.html"`)
      .replaceAll('href="/exams"', `href="${base}exams.html"`)
      .replaceAll('href="/"', `href="${base}"`);
  }
  writeFileSync(p, html);
}
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
writeFileSync(join(out, '.nojekyll'), '');
console.log(`demo site built in ${out}/ (base ${base}): ${published} articles, ${seed.siteIndex.links.items.length} links`);
