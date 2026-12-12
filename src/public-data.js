// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:46 Asia/Dhaka · Reason: P3 public reads. List pages read one index doc; an article page reads one article doc.
import { doc, getDoc } from 'firebase/firestore/lite';
import { db } from './firebase-lite.js';
import { safeUrl } from './markdown.js';

export async function loadIndex(name) {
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
  try {
    const snap = await getDoc(doc(db, 'articles', id));
    return snap.exists() ? snap.data() : null;
  } catch (e) {
    if (String(e.code || '').includes('permission-denied')) return null; // draft or hidden
    throw e;
  }
}
