// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock)
// Reason: P2 exam-taking page: start (server time), answer, autosave, timer, submit. Rules enforce every limit again.
import { doc, getDoc, setDoc, updateDoc, collection, getDocs, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase.js';
import { $, el, bnNum, fmtTime, toDate, isPaid, param, requireUser, setStatus, firebaseErrorBn } from './common.js';

const LETTERS = ['ক', 'খ', 'গ', 'ঘ'];
const SAVE_DELAY_MS = 2500;

let exam, attemptRef, answers = {}, deadline, skewMs = 0, saveTimer = null, submitted = false, questions = [];

// Same order for a student every time, different between students.
function seededOrder(items, seedText) {
  let h = 2166136261;
  for (const c of seedText) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const score = (s) => { let x = h; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0; };
  return [...items].sort((a, b) => score(a.id) - score(b.id));
}

const serverNow = () => Date.now() + skewMs;

function show(section) {
  for (const s of ['#intro', '#paper', '#done']) $(s).hidden = s !== section;
}

async function main() {
  const { user, profile } = await requireUser();
  const id = param('id');
  attemptRef = doc(db, 'attempts', `${id}_${user.uid}`);
  try {
    const eSnap = await getDoc(doc(db, 'exams', id));
    exam = eSnap.data();
    $('#title').textContent = exam.title_bn;
    const start = toDate(exam.startAt), end = toDate(exam.endAt);
    $('#meta').textContent = `${bnNum(exam.questionCount)}টি প্রশ্ন · ${bnNum(exam.durationMin)} মিনিট · শেষ ${fmtTime(end)}`;

    const aSnap = await getDoc(attemptRef);
    if (aSnap.exists()) {
      const a = aSnap.data();
      if (a.status === 'submitted') return finished('আপনার উত্তর আগেই জমা হয়েছে।');
      return resume(a, user.uid, id);
    }
    const now = new Date();
    if (now < start) return setStatus(`পরীক্ষা শুরু হবে ${fmtTime(start)}।`);
    if (now > end) return setStatus('এই পরীক্ষার সময় শেষ।');
    if (!isPaid(profile)) return setStatus('পরীক্ষার access এখন চালু নেই। শিক্ষকের সাথে কথা বলুন।', 'warn');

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
  answers = { ...(a.answers || {}) };
  const startedAt = toDate(a.startedAt).getTime();
  deadline = Math.min(startedAt + exam.durationMin * 60 * 1000, toDate(exam.endAt).getTime());
  const qSnap = await getDocs(collection(db, 'exams', id, 'questions'));
  questions = qSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((x, y) => x.order - y.order);
  if (exam.shuffle) questions = seededOrder(questions, uid + id);
  renderPaper();
  show('#paper');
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
  updateCount();
  $('#save-state').textContent = 'সংরক্ষণ বাকি…';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, SAVE_DELAY_MS);
}

async function save() {
  if (submitted) return;
  try {
    await updateDoc(attemptRef, { answers });
    $('#save-state').textContent = 'সংরক্ষিত';
  } catch (e) {
    $('#save-state').textContent = 'সংরক্ষণ হয়নি, আবার চেষ্টা হবে';
    saveTimer = setTimeout(save, SAVE_DELAY_MS * 2);
  }
}

function tick() {
  if (submitted) return;
  const left = Math.max(0, deadline - serverNow());
  const m = Math.floor(left / 60000), s = Math.floor((left % 60000) / 1000);
  $('#timer').textContent = `${bnNum(String(m).padStart(2, '0'))}:${bnNum(String(s).padStart(2, '0'))}`;
  $('#timer').dataset.low = left < 60000 ? 'yes' : 'no';
  if (left <= 0) return submit(true);
  setTimeout(tick, 500);
}

async function submit(auto) {
  if (submitted) return;
  if (!auto) {
    const missing = questions.length - Object.keys(answers).length;
    const msg = missing > 0 ? `${bnNum(missing)}টি প্রশ্নের উত্তর দেননি। তবু জমা দেবেন?` : 'উত্তর জমা দেবেন? জমা দিলে আর বদলানো যাবে না।';
    if (!window.confirm(msg)) return;
  }
  clearTimeout(saveTimer);
  $('#submit').disabled = true;
  setStatus(auto ? 'সময় শেষ, উত্তর জমা হচ্ছে…' : 'জমা হচ্ছে…');
  try {
    await updateDoc(attemptRef, { answers, status: 'submitted', submittedAt: serverTimestamp() });
    submitted = true;
    finished(auto ? 'সময় শেষ হওয়ায় আপনার উত্তর জমা হয়েছে।' : 'আপনার উত্তর জমা হয়েছে।');
  } catch (e) {
    $('#submit').disabled = false;
    setStatus(`${firebaseErrorBn(e)} সময় পেরিয়ে গেলে শেষ সংরক্ষিত উত্তরই থাকবে।`, 'error');
  }
}

function finished(text) {
  submitted = true;
  setStatus('');
  $('#done-text').textContent = `${text} শিক্ষক ফল প্রকাশ করলে "আমার পরীক্ষা" page-এ ফল দেখা যাবে।`;
  show('#done');
}

main();
