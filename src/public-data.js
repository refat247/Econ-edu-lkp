// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:46 Asia/Dhaka · Reason: P3 public reads. List pages read one index doc; an article page reads one article doc.
import { doc, getDoc } from 'firebase/firestore/lite';
import { db } from './firebase-lite.js';
import { safeUrl } from './markdown.js';

// GitHub Pages demo (Claude · claude-opus-5-5 · 2026-12-14 05:46 Asia/Dhaka): the demo build defines __DEMO__
// and reads synthetic JSON files instead of Firestore. The Firebase build leaves __DEMO__ undefined.
// eslint-disable-next-line no-undef
const DEMO = typeof __DEMO__ !== 'undefined' && __DEMO__ === true;
const DATE_KEYS = ['publishedAt', 'updatedAt', 'createdAt'];
function reviveDates(o) {
  if (o && typeof o === 'object') for (const k of DATE_KEYS) if (typeof o[k] === 'string') o[k] = new Date(o[k]);
  return o;
}
async function demoJson(path) {
  const r = await fetch(path, { cache: 'no-cache' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`demo data ${r.status}`);
  return r.json();
}

export async function loadIndex(name) {
  if (DEMO) return ((await demoJson(`demo-data/index-${encodeURIComponent(name)}.json`))?.items || []).map(reviveDates);
  const snap = await getDoc(doc(db, 'siteIndex', name));
  return snap.exists() ? (snap.data().items || []) : [];
}

// Links: hide anything without a working https address (empty, http, javascript:, broken).
export function cleanLinks(items) {
  return items
    .map((l) => ({ ...l, href: safeUrl(l.url) }))
    .filter((l) => l.href && typeof l.title_bn === 'string' && l.title_bn.trim());
}

export async function loadArticle(id) {
  if (!/^[a-z0-9-]{1,80}$/.test(id || '')) return null;
  if (DEMO) return reviveDates(await demoJson(`demo-data/articles/${id}.json`));
  try {
    const snap = await getDoc(doc(db, 'articles', id));
    return snap.exists() ? snap.data() : null;
  } catch (e) {
    if (String(e.code || '').includes('permission-denied')) return null; // draft or hidden
    throw e;
  }
}
