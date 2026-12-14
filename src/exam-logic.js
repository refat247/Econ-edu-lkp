// Writer: Claude · model claude-opus-5-5 · 2026-12-13 00:44 Asia/Dhaka · Reason: P6 F9 pure helper (unit-tested)
// Server answers first, then this phone's backup on top. Only real question ids and options 0–3 survive,
// so a bad or old backup can never push the answer count past the rules' questionCount limit.
export function mergeAnswers(server, local, questionIds) {
  const ids = new Set(questionIds);
  const out = {};
  for (const src of [server || {}, local || {}]) {
    for (const [q, k] of Object.entries(src)) if (ids.has(q) && Number.isInteger(k) && k >= 0 && k <= 3) out[q] = k;
  }
  return out;
}

// P6 F6: the login page may send a student back only to a page of this site (with or without .html,
// because Firebase Hosting cleanUrls drops it). Anything else goes to the exam list.
export function safeNext(n) {
  return typeof n === 'string' && /^[a-z]+(\.html)?(\?[\w=&%-]*)?$/.test(n) ? n : 'exams.html';
}

// P6 round 2 (Claude · claude-opus-5-5 · 2026-12-13 01:05 Asia/Dhaka · Reason: Gemini R2-1, R2-3)
// R2-1: server clock from a hosting response. A CDN copy can carry a Date header up to 5 minutes old,
// so the Age header (seconds the copy has waited in the CDN) is added back. Skew under 2 s is ignored.
export function skewFromHeaders(dateHeader, ageHeader, before, after) {
  const d = Date.parse(dateHeader || '');
  if (!Number.isFinite(d)) return 0;
  const age = Number.parseInt(ageHeader || '0', 10);
  const ageMs = Number.isFinite(age) && age > 0 ? age * 1000 : 0;
  const sk = d + ageMs + 500 - Math.round((before + after) / 2); // Date header has 1-second steps
  return Math.abs(sk) > 2000 ? sk : 0;
}

// R2-3: this user's answer backups on this phone (exam_<examId>_<uid>), removed at logout.
export function examBackupKeys(keys, uid) {
  if (!uid) return [];
  return [...keys].filter((k) => typeof k === 'string' && k.startsWith('exam_') && k.endsWith(`_${uid}`));
}

// P7 (Writer: Claude · claude-opus-5-5 · 2026-12-14 06:10 Asia/Dhaka · Reason: read-only review 2026-12-14, findings #3 #4 #9)
// Pure timing helpers for the exam page. All times are server-clock milliseconds.
export const LAST_MINUTES_MS = 2 * 60 * 1000;

// #4: in the last 2 minutes a chosen answer is saved after a much shorter wait than usual.
// Free tier (Writer: Claude · claude-opus-5-5 · 2026-12-14 17:40 Asia/Dhaka · Reason: owner approved plan to stay on Spark):
// ~700 ms, not 0, so quick changes of mind become one write. The phone backup still holds every answer.
export const LAST_SAVE_DELAY_MS = 700;
export function saveDelay(now, deadline, normalDelay, lastDelay = LAST_SAVE_DELAY_MS) {
  return deadline - now <= LAST_MINUTES_MS ? Math.min(lastDelay, normalDelay) : normalDelay;
}

// Free tier: a failed automatic submit tries again after 3, 6, 12, 24, 48 s (at most 5 times),
// and never past the moment the rules stop accepting it. null = stop trying.
export const SUBMIT_RETRY_BASE_MS = 3000;
export const SUBMIT_RETRY_MAX = 5;
export function submitRetryDelay(attempt, now, deadline, grace) {
  if (attempt >= SUBMIT_RETRY_MAX) return null;
  const left = deadline + grace - now;
  if (left <= 0) return null;
  return Math.min(SUBMIT_RETRY_BASE_MS * 2 ** attempt, left);
}

// #4 #9: the rules accept a write until deadline + grace. After that, trying again is useless.
export const canStillWrite = (now, deadline, grace) => now <= deadline + grace;

// #3: "mm:ss" or "h:mm:ss" left until a moment (never negative).
export function clockLeft(ms) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  const p = (n) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
}
