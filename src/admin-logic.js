// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:50 Asia/Dhaka
// Reason: P4 admin rules of thumb as pure functions (unit-tested): access extension, grading, index rebuild, form checks.
import { safeUrl } from './markdown.js';

const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);

const toMs = (v) => (v == null ? null : typeof v.toDate === 'function' ? v.toDate().getTime() : v instanceof Date ? v.getTime() : Number(v));

// New payment: access continues from the later of "now" and the current paidUntil, for whole calendar months.
export function extendPaid(currentPaidUntil, now, months) {
  const m = Math.trunc(Number(months));
  if (!(m >= 1 && m <= 12)) throw new Error('months must be 1–12');
  const cur = toMs(currentPaidUntil);
  const from = new Date(cur && cur > toMs(now) ? cur : toMs(now));
  const to = new Date(from);
  to.setMonth(to.getMonth() + m);
  return { coversFrom: from, coversTo: to };
}

// Payment form check. Only the last 4 digits of a transaction id are kept (no full TrxID in the database).
export function checkPayment({ amountBDT, method, refLast4, months }) {
  const errs = [];
  if (!(Number.isInteger(amountBDT) && amountBDT > 0 && amountBDT <= 100000)) errs.push('টাকার পরিমাণ ঠিক নেই');
  if (!['bkash', 'nagad', 'cash', 'other'].includes(method)) errs.push('কীভাবে টাকা দিয়েছে বেছে নিন');
  if (!/^\d{0,4}$/.test(refLast4 || '')) errs.push('Transaction ID-র শুধু শেষ ৪ সংখ্যা দিন');
  if (!(Number.isInteger(months) && months >= 1 && months <= 12)) errs.push('মাস ১ থেকে ১২');
  return errs;
}

// Grade every attempt (submitted, or timed out with saved answers) against the key.
export function gradeAttempts(attempts, keyAnswers, { marksPerQuestion = 1, negativeMark = 0 } = {}) {
  const graded = attempts.map((a) => {
    let correct = 0;
    let wrong = 0;
    for (const [qId, pick] of Object.entries(a.answers || {})) {
      if (!(qId in keyAnswers)) continue;
      if (pick === keyAnswers[qId]) correct += 1; else wrong += 1;
    }
    const score = Math.round((correct * marksPerQuestion - wrong * negativeMark) * 100) / 100;
    return { id: a.id, uid: a.uid, correctCount: correct, score };
  });
  const count = graded.length;
  const avg = count ? Math.round((graded.reduce((s, g) => s + g.score, 0) / count) * 10) / 10 : 0;
  return { graded, stats: { avg, count } };
}

export function articleIndex(articles) {
  return articles.filter((a) => a.status === 'published')
    .map((a) => ({ id: a.id, slug: a.slug || a.id, title_bn: a.title_bn, summary_bn: a.summary_bn || '', level: a.level, chapterTags: a.chapterTags || [], publishedAt: a.publishedAt || null }))
    .sort((x, y) => (toMs(y.publishedAt) || 0) - (toMs(x.publishedAt) || 0));
}

export function linkIndex(links) {
  return links.filter((l) => l.status === 'published' && safeUrl(l.url))
    .map((l) => ({ id: l.id, title_bn: l.title_bn, url: safeUrl(l.url), kind: l.kind, level: l.level }));
}

export function linkKind(url) {
  const u = safeUrl(url);
  if (!u) return null;
  const h = new URL(u).hostname.replace(/^www\./, '');
  if (h === 'youtube.com' || h === 'youtu.be' || h === 'm.youtube.com') return 'youtube';
  if (/\.pdf$/i.test(new URL(u).pathname)) return 'pdf';
  return 'website';
}

// Short ascii id for a new document; Bangla titles fall back to a time-based id.
export function makeId(prefix, title, now = Date.now()) {
  const ascii = String(title || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
  return `${prefix}-${ascii || now.toString(36)}`;
}

export function readingMinutes(md) {
  const words = String(md || '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 150));
}

// Exam form check (before any write).
export function checkExam({ title_bn, batchIds, startAt, endAt, durationMin, questions }) {
  const errs = [];
  if (!title_bn || !title_bn.trim()) errs.push('পরীক্ষার নাম দিন');
  if (!batchIds?.length) errs.push('অন্তত একটি batch বেছে নিন');
  const s = toMs(startAt); const e = toMs(endAt);
  if (!s || !e || Number.isNaN(s) || Number.isNaN(e)) errs.push('শুরু ও শেষের সময় দিন');
  else if (e <= s) errs.push('শেষের সময় শুরুর পরে হতে হবে');
  if (!(Number.isInteger(durationMin) && durationMin >= 1 && durationMin <= 300)) errs.push('সময় (মিনিট) ১ থেকে ৩০০');
  else if (s && e && durationMin * 60000 > e - s) errs.push('পরীক্ষার সময় শুরু-শেষের ফাঁকের চেয়ে বেশি');
  if (!questions?.length) errs.push('অন্তত একটি প্রশ্ন দিন');
  if ((questions?.length || 0) > 100) errs.push('একটি পরীক্ষায় সর্বোচ্চ ১০০ প্রশ্ন');
  (questions || []).forEach((q, i) => {
    if (!q.stem_bn?.trim() || q.options_bn?.length !== 4 || q.options_bn.some((o) => !o?.trim()) || ![0, 1, 2, 3].includes(q.answer)) {
      errs.push(`প্রশ্ন ${bn(i + 1)}: প্রশ্ন, চারটি উত্তর আর সঠিক উত্তর দিন`);
    }
  });
  return errs;
}
