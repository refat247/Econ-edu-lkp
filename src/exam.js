// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock)
// Reason: P2 exam-taking page: start (server time), answer, autosave, timer, submit. Rules enforce every limit again.
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { $, el, bnNum, fmtTime, toDate, isPaid, param, requireUser, setStatus, firebaseErrorBn } from './common.js';
import { mergeAnswers, skewFromHeaders, saveDelay, canStillWrite, clockLeft, submitRetryDelay } from './exam-logic.js';
// P7 fixes (Writer: Claude · claude-opus-5-5 · 2026-12-14 06:10 Asia/Dhaka · Reason: read-only review 2026-12-14 #3 #4 #9):
// #3 a page opened before the start waits on the server clock and opens the start button by itself;
// #4 last-2-minute answers save after ~0.7 s, a failed auto-submit tries again (backoff, at most 5 times) inside the grace, 'online' saves again;
// #9 saving stops once the rules can no longer accept it.

const LETTERS = ['ক', 'খ', 'গ', 'ঘ'];
const SAVE_DELAY_MS = 2500;
// P6 fixes (Claude · claude-opus-5-5 · 2026-12-13 00:44 Asia/Dhaka · Reason: Gemini review F7, F9):
// the timer uses server time after a reload too, and answers are also kept on the phone so a reload offline loses nothing.
const GRACE_MS = 60 * 1000;
let backupKey = '';

let exam, attemptRef, answers = {}, deadline, skewMs = 0, saveTimer = null, submitted = false, questions = [];
let submitting = false, submitWanted = false, submitRetries = 0;

// Same order for a student every time, different between students.
function seededOrder(items, seedText) {
  let h = 2166136261;
  for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const score = (s) => { let x = h; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0; };
  return [...items].sort((a, b) => score(a.id) - score(b.id));
}

const serverNow = () => Date.now() + skewMs;

// Server clock from the hosting server's Date header (same site, no extra Firestore read). 0 if it cannot be read.
// P6 R2-1: a fresh URL each time so the CDN cannot answer from an old copy, and Age is counted if it still does.
async function measureSkew() {
  try {
    const before = Date.now();
    const r = await fetch(`${location.pathname}?clock=${before}`, { method: 'HEAD', cache: 'no-store' });
    const after = Date.now();
    return skewFromHeaders(r.headers.get('date'), r.headers.get('age'), before, after);
  } catch { return 0; }
}

// Local copy of answers (this phone only). Only real question ids and options 0–3 are kept.
function readBackup() {
  try { return JSON.parse(localStorage.getItem(backupKey) || '{}') || {}; } catch { return {}; }
}
function writeBackup() {
  try { localStorage.setItem(backupKey, JSON.stringify(answers)); } catch { /* storage full or blocked: server copy still used */ }
}
function clearBackup() {
  try { localStorage.removeItem(backupKey); } catch { /* ignore */ }
}

// #3: show a live countdown until the start moment (server clock), then resolve.
function waitUntil(start) {
  return new Promise((resolve) => {
    const step = () => {
      const left = start.getTime() - serverNow();
      if (left <= 0) { setStatus(''); resolve(); return; }
      setStatus(`পরীক্ষা শুরু হবে ${fmtTime(start)}। আর ${bnNum(clockLeft(left))} বাকি। এই page খোলা রাখুন, সময় হলে "শুরু করুন" নিজেই আসবে।`);
      setTimeout(step, Math.min(1000, left));
    };
    step();
  });
}

function show(section) {
  for (const s of ['#intro', '#paper', '#done']) $(s).hidden = s !== section;
}

async function main() {
  const { user, profile } = await requireUser();
  const id = param('id');
  attemptRef = doc(db, 'attempts', `${id}_${user.uid}`);
  backupKey = `exam_${id}_${user.uid}`;
  try {
    const eSnap = await getDoc(doc(db, 'exams', id));
    exam = eSnap.data();
    $('#title').textContent = exam.title_bn;
    const start = toDate(exam.startAt), end = toDate(exam.endAt);
    $('#meta').textContent = `${bnNum(exam.questionCount)}টি প্রশ্ন · ${bnNum(exam.durationMin)} মিনিট · শেষ ${fmtTime(end)}`;

    const [aSnap, sk] = await Promise.all([getDoc(attemptRef), measureSkew()]);
    skewMs = sk; // #3: server clock before the start too, not only after a reload
    if (aSnap.exists()) {
      const a = aSnap.data();
      if (a.status === 'submitted') return finished('আপনার উত্তর আগেই জমা হয়েছে।');
      return resume(a, user.uid, id);
    }
    // #3: a page opened early counts down and opens the start button by itself (no reload needed).
    if (serverNow() < start.getTime()) await waitUntil(start);
    if (serverNow() > end.getTime()) return setStatus('এই পরীক্ষার সময় শেষ।');
    if (!isPaid(profile, new Date(serverNow()))) return setStatus('পরীক্ষার access এখন চালু নেই। শিক্ষকের সাথে কথা বলুন।', 'warn');

    show('#intro');
    $('#start').addEventListener('click', async () => {
      $('#start').disabled = true;
      setStatus('শুরু হচ্ছে…');
      try {
        const before = Date.now();
        await setDoc(attemptRef, { examId: id, uid: user.uid, status: 'in_progress', startedAt: serverTimestamp(), answers: {} });
        const a = (await getDoc(attemptRef)).data();
        skewMs = toDate(a.startedAt).getTime() - Math.round((before + Date.now()) / 2);
        setStatus('');
        resume(a, user.uid, id);
      } catch (e) {
        $('#start').disabled = false;
        setStatus(firebaseErrorBn(e), 'error');
      }
    });
  } catch (e) {
    setStatus(firebaseErrorBn(e), 'error');
  }
}

async function resume(a, uid, id) {
  const startedAt = toDate(a.startedAt).getTime();
  deadline = Math.min(startedAt + exam.durationMin * 60 * 1000, toDate(exam.endAt).getTime());
  if (exam.status !== 'scheduled' || serverNow() > deadline + GRACE_MS) {
    clearBackup();
    return finished('এই পরীক্ষার সময় শেষ। শেষ সংরক্ষিত উত্তরই জমা হিসেবে ধরা হবে।');
  }
  const qSnap = await getDocs(collection(db, 'exams', id, 'questions'));
  questions = qSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((x, y) => x.order - y.order);
  if (exam.shuffle) questions = seededOrder(questions, uid + id);
  answers = mergeAnswers(a.answers, readBackup(), questions.map((q) => q.id));
  renderPaper();
  show('#paper');
  // #4: when the connection comes back, send what is waiting (a wanted submit first).
  window.addEventListener('online', () => {
    if (submitted) return;
    if (submitWanted) submit(true); else save();
  });
  if (Object.keys(answers).some((q) => answers[q] !== (a.answers || {})[q])) {
    $('#save-state').textContent = 'এই phone-এ রাখা উত্তর ফিরিয়ে আনা হয়েছে, সংরক্ষণ হচ্ছে…';
    saveTimer = setTimeout(save, 0);
  }
  tick();
}

function renderPaper() {
  $('#questions').replaceChildren(...questions.map((q, i) => el('li', { class: 'question', 'data-q': q.id },
    el('p', { class: 'stem' }, `${bnNum(i + 1)}. ${q.stem_bn}`),
    el('div', { class: 'options', role: 'radiogroup' }, ...q.options_bn.map((opt, k) => el('label', { class: 'option' },
      el('input', { type: 'radio', name: q.id, value: String(k), checked: answers[q.id] === k, onchange: () => choose(q.id, k) }),
      el('span', {}, `${LETTERS[k]}. ${opt}`)))))));
  updateCount();
  $('#submit').addEventListener('click', () => submit(false));
}

function updateCount() {
  $('#answered').textContent = `${bnNum(Object.keys(answers).length)} / ${bnNum(questions.length)} উত্তর দেওয়া`;
}

function choose(qId, k) {
  if (submitted) return;
  answers[qId] = k;
  writeBackup();
  updateCount();
  $('#save-state').textContent = 'সংরক্ষণ বাকি…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, saveDelay(serverNow(), deadline, SAVE_DELAY_MS)); // #4: ~0.7 s in the last 2 minutes
}

async function save() {
  if (submitted || submitting) return;
  if (!canStillWrite(serverNow(), deadline, GRACE_MS)) { // #9: the rules would refuse it now
    $('#save-state').textContent = 'সময় শেষ, আর সংরক্ষণ হবে না';
    return;
  }
  if (!navigator.onLine) $('#save-state').textContent = 'Internet নেই; এই phone-এ রাখা আছে, সংযোগ ফিরলে সংরক্ষণ হবে';
  try {
    await updateDoc(attemptRef, { answers });
    $('#save-state').textContent = 'সংরক্ষিত';
  } catch (e) {
    if (!canStillWrite(serverNow(), deadline, GRACE_MS)) { $('#save-state').textContent = 'সময় শেষ, আর সংরক্ষণ হবে না'; return; }
    $('#save-state').textContent = 'সংরক্ষণ হয়নি, আবার চেষ্টা হবে';
    saveTimer = setTimeout(save, SAVE_DELAY_MS * 2);
  }
}

let lastMinuteWarned = false;
function tick() {
  if (submitted) return;
  const left = Math.max(0, deadline - serverNow());
  const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
  $('#timer').textContent = `${bnNum(String(m).padStart(2, '0'))}:${bnNum(String(s).padStart(2, '0'))}`;
  $('#timer').dataset.low = left < 60000 ? 'yes' : 'no';
  // Group খ C7 (Claude · claude-opus-5-5 · 2026-12-14 03:51 Asia/Dhaka): one spoken + written warning when one minute is left.
  if (left > 0 && left < 60000 && !lastMinuteWarned) { lastMinuteWarned = true; setStatus('আর ১ মিনিট বাকি। উত্তরগুলো দেখে নিন।', 'warn'); }
  if (left <= 0) return submit(true);
  setTimeout(tick, 500);
}

async function submit(auto) {
  if (submitted || submitting) return;
  if (!auto) {
    const missing = questions.length - Object.keys(answers).length;
    const msg = missing > 0 ? `${bnNum(missing)}টি প্রশ্নের উত্তর দেননি। তবু জমা দেবেন?` : 'উত্তর জমা দেবেন? জমা দিলে আর বদলানো যাবে না।';
    if (!window.confirm(msg)) return;
  }
  submitting = true;
  submitWanted = true;
  clearTimeout(saveTimer);
  $('#submit').disabled = true;
  setStatus(auto ? 'সময় শেষ, উত্তর জমা হচ্ছে…' : 'জমা হচ্ছে…');
  // #4: offline, the Firestore SDK keeps the write waiting instead of failing; say so clearly.
  const slow = setTimeout(() => {
    if (!submitted) setStatus(`Internet নেই মনে হচ্ছে। সংযোগ ফিরলেই উত্তর জমা হবে${auto ? '; সময় শেষের ১ মিনিটের মধ্যে ফিরতে হবে' : ''}। Page বন্ধ করবেন না।`, 'warn');
  }, 5000);
  try {
    await updateDoc(attemptRef, { answers, status: 'submitted', submittedAt: serverTimestamp() });
    submitted = true;
    clearBackup();
    finished(auto ? 'সময় শেষ হওয়ায় আপনার উত্তর জমা হয়েছে।' : 'আপনার উত্তর জমা হয়েছে।');
  } catch (e) {
    $('#submit').disabled = false;
    // #4: an automatic submit tries again while the rules can still accept it (free tier: backoff, at most 5 times).
    const wait = auto ? submitRetryDelay(submitRetries, serverNow(), deadline, GRACE_MS) : null;
    if (wait != null) {
      submitRetries += 1;
      setStatus('জমা হয়নি, আবার চেষ্টা হচ্ছে… page বন্ধ করবেন না।', 'warn');
      setTimeout(() => submit(true), wait);
    } else {
      setStatus(`${firebaseErrorBn(e)} সময় পেরিয়ে গেলে শেষ সংরক্ষিত উত্তরই থাকবে।`, 'error');
    }
  } finally {
    clearTimeout(slow);
    submitting = false;
  }
}

function finished(text) {
  submitted = true;
  clearBackup();
  setStatus('');
  $('#done-text').textContent = `${text} শিক্ষক ফল প্রকাশ করলে "আমার পরীক্ষা" page-এ ফল দেখা যাবে।`;
  show('#done');
}

main();
