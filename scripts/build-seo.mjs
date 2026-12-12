// Writer: Claude · model claude-opus-5-5 · 2026-12-13 02:29 Asia/Dhaka · Reason: map C11. Run once at launch (P7), after the real site address is known:
//   SITE_ORIGIN=https://<site>.web.app FIREBASE_PROJECT_ID=<project> node scripts/build-seo.mjs
// Writes public/sitemap.xml and public/robots.txt (with the Sitemap line). Reads only the PUBLIC articles index,
// the same document anyone can read. Without SITE_ORIGIN it stops and changes nothing (no address is guessed).
import { writeFileSync } from 'node:fs';
import { buildSitemap, buildRobots } from '../src/seo-logic.js';

const origin = process.env.SITE_ORIGIN;
const project = process.env.FIREBASE_PROJECT_ID;
if (!origin) { console.error('SITE_ORIGIN is not set (example: https://name.web.app). Nothing written.'); process.exit(1); }

let articles = [];
if (project) {
  const host = process.env.FIRESTORE_EMULATOR_HOST ? `http://${process.env.FIRESTORE_EMULATOR_HOST}` : 'https://firestore.googleapis.com';
  const res = await fetch(`${host}/v1/projects/${project}/databases/(default)/documents/siteIndex/articles`);
  if (!res.ok) { console.error(`Could not read the articles index (${res.status}). Nothing written.`); process.exit(1); }
  const doc = await res.json();
  const items = doc.fields?.items?.arrayValue?.values || [];
  articles = items.map((v) => {
    const f = v.mapValue?.fields || {};
    return { id: f.id?.stringValue, publishedAt: f.publishedAt?.timestampValue };
  });
}
const xml = buildSitemap(origin, articles);
writeFileSync('public/sitemap.xml', xml);
writeFileSync('public/robots.txt', buildRobots(origin));
console.log(`sitemap.xml: ${xml.match(/<url>/g).length} addresses (${articles.length} articles). robots.txt updated.`);
