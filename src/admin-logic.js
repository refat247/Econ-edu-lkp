// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:50 Asia/Dhaka
// Reason: P4 admin rules of thumb as pure functions (unit-tested): access extension, grading, index rebuild, form checks.
import { safeUrl } from './markdown.js';

const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);

const toMs = (v) => (v == null ? null : typeof v.toDate === 'function' ? v.toDate().getTime() : v instanceof Date ? v.getTime() : Number(v));

// New payment: access continues from the later of "now" and the current paidUntil, for whole calendar months.
// P6 F7 (Claude · claude-opus-5-5 · 2026-12-13 00:44 Asia/Dhaka): months are counted on the Dhaka calendar
// (UTC+6, no daylight saving) and the day is clamped to the month's last day, so 31 Jan + 1 month = 28/29 Feb, not 3 March.
const DHAKA_MS = 6 * 60 * 60 * 1000;
export function addMonthsDhaka(ms, m) {
  const d = new Date(ms + DHAKA_MS); // read the UTC fields as Dhaka wall-clock time
  const y = d.getUTCFullYear();
  const mon = d.getUTCMonth() + m;
  const lastDay = new Date(Date.UTC(y, mon + 1, 0)).getUTCDate();
  const day = Math.min(d.getUTCDate(), lastDay);
  return Date.UTC(y, mon, day, d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds(), d.getUTCMilliseconds()) - DHAKA_MS;
}
// P6 F7: the teacher's exam times are always Dhaka time, even if the phone or laptop is set to another zone.
const pad2 = (n) => String(n).padStart(2, '0');
export function toDhakaInput(d) {
  if (!d) return '';
  const x = new Date(d.getTime() + DHAKA_MS);
  return `${x.getUTCFullYear()}-${pad2(x.getUTCMonth() + 1)}-${pad2(x.getUTCDate())}T${pad2(x.getUTCHours())}:${pad2(x.getUTCMinutes())}`;
}
export function fromDhakaInput(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(v || ''));
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - DHAKA_MS) : null;
}
// P6 F2: results may be released only after the exam's end + the same 60 s grace the rules give students.
export const GRACE_MS = 60 * 1000;
export const canReleaseAt = (exam, now) => exam.status === 'scheduled' && toMs(exam.endAt) + GRACE_MS <= toMs(now);
export function extendPaid(currentPaidUntil, now, months) {
  const m = Math.trunc(Number(months));
  if (!(m >= 1 && m <= 12)) throw new Error('months must be 1–12');
  const cur = toMs(currentPaidUntil);
  const fromMs = cur && cur > toMs(now) ? cur : toMs(now);
  return { coversFrom: new Date(fromMs), coversTo: new Date(addMonthsDhaka(fromMs, m)) };
}

// Payment form check. Only the last 4 characters of a transaction id are kept (no full TrxID in the database).
// P6 F5: bKash/Nagad TrxIDs mix capital letters and digits, so A–Z and 0–9 are allowed (stored in capitals).
export const normRef = (v) => String(v || '').trim().toUpperCase();
export function checkPayment({ amountBDT, method, refLast4, months }) {
  const errs = [];
  if (!(Number.isInteger(amountBDT) && amountBDT > 0 && amountBDT <= 100000)) errs.push('টাকার পরিমাণ ঠিক নেই');
  if (!['bkash', 'nagad', 'cash', 'other'].includes(method)) errs.push('কীভাবে টাকা দিয়েছে বেছে নিন');
  if (!/^[A-Z0-9]{0,4}$/.test(normRef(refLast4))) errs.push('Transaction ID-র শুধু শেষ ৪টি অক্ষর বা সংখ্যা দিন');
  if (!(Number.isInteger(months) && months >= 1 && months <= 12)) errs.push('মাস ১ থেকে ১২');
  return errs;
}

// Grade every attempt (submitted, or timed out with saved answers) against the key.
export function gradeAttempts(attempts, keyAnswers, { marksPerQuestion = 1, negativeMark = 0 } = {}) {
  const graded = attempts.map((a) => {
    let correct = 0;
    let wrong = 0;
    for (const [qId, pick] of Object.entries(a.answers || {})) {
      if (!Object.hasOwn(keyAnswers, qId)) continue; // P6 F8: ignore 'constructor', 'toString' and other inherited names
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
