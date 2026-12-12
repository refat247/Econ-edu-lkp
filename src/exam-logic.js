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
