// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock) · Reason: P2 result page (own score + batch average)
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from './firebase.js';
import { $, el, bnNum, param, requireUser, setStatus, firebaseErrorBn } from './common.js';

const LETTERS = ['ক', 'খ', 'গ', 'ঘ'];
const VERDICT = { ok: 'সঠিক', wrong: 'ভুল', none: 'উত্তর দেওয়া হয়নি' };

async function main() {
  const { user } = await requireUser();
  const id = param('id');
  // P7 #8 (Writer: Claude · claude-opus-5-5 · 2026-12-14 06:10 Asia/Dhaka · Reason: read-only review 2026-12-14):
  // a wrong link or a missing answer key gets its own clear Bangla message instead of a crash.
  if (!id || !/^[A-Za-z0-9-]{1,80}$/.test(id)) { setStatus('পরীক্ষাটি খুঁজে পাওয়া যায়নি। "আমার পরীক্ষা" থেকে আবার খুলুন।', 'warn'); return; }
  try {
    const eSnap = await getDoc(doc(db, 'exams', id));
    if (!eSnap.exists()) { setStatus('পরীক্ষাটি খুঁজে পাওয়া যায়নি। "আমার পরীক্ষা" থেকে আবার খুলুন।', 'warn'); return; }
    const exam = eSnap.data();
    $('#title').textContent = exam.title_bn;
    if (exam.status !== 'released') { setStatus('ফল এখনো প্রকাশ হয়নি। শিক্ষক প্রকাশ করলে এখানে দেখা যাবে।'); return; }
    const aSnap = await getDoc(doc(db, 'attempts', `${id}_${user.uid}`));
    if (!aSnap.exists()) { setStatus('আপনি এই পরীক্ষা দেননি।'); return; }
    const a = aSnap.data();
    const total = exam.questionCount * (exam.marksPerQuestion || 1);
    $('#score').replaceChildren(
      el('div', { class: 'big', 'data-testid': 'my-score' }, a.score == null ? 'নম্বর এখনো বসানো হয়নি' : `${bnNum(a.score)} / ${bnNum(total)}`),
      // Group খ C10 moment (Claude · claude-opus-5-5 · 2026-12-14 04:19 Asia/Dhaka): own score as a short bar
      a.score == null ? null : el('meter', { min: '0', max: String(total), value: String(Math.max(0, a.score)),
        'aria-label': `আপনার নম্বর ${bnNum(a.score)}, মোট ${bnNum(total)}`, 'data-testid': 'score-bar' }),
      // P7 #11: an exam can be shared by several batches, so this is the exam's average, not one batch's.
      exam.stats ? el('p', { 'data-testid': 'batch-avg' }, `এই পরীক্ষার গড়: ${bnNum(exam.stats.avg)} (${bnNum(exam.stats.count)} জন)`) : null,
    );
    const [keySnap, qSnap] = await Promise.all([
      getDoc(doc(db, 'examKeys', id)),
      getDocs(collection(db, 'exams', id, 'questions')),
    ]);
    const key = keySnap.data();
    if (!key?.answers) { $('#review').replaceChildren(el('li', { class: 'muted' }, 'সঠিক উত্তরের তালিকা এখনো পাওয়া যায়নি। শিক্ষকের সাথে কথা বলুন।')); return; }
    const qs = qSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((x, y) => x.order - y.order);
    $('#review').replaceChildren(...qs.map((q) => {
      const mine = a.answers?.[q.id];
      const right = key.answers[q.id];
      // Group খ C1/C6 (Claude · claude-opus-5-5 · 2026-12-14 03:50 Asia/Dhaka): the state is said in words, not by colour alone.
      const state = mine == null ? 'none' : mine === right ? 'ok' : 'wrong';
      return el('li', { class: `review ${state}`, 'data-state': state },
        el('div', { class: 'review-head' },
          el('span', { class: `tag ${state}`, 'data-testid': 'verdict' }, VERDICT[state])),
        el('p', { class: 'stem' }, q.stem_bn),
        el('p', {}, `আপনার উত্তর: ${mine == null ? 'উত্তর দেওয়া হয়নি' : `${LETTERS[mine]}. ${q.options_bn[mine]}`}`),
        el('p', {}, `সঠিক উত্তর: ${LETTERS[right]}. ${q.options_bn[right]}`),
        key.explanations_bn?.[q.id] ? el('p', { class: 'muted' }, key.explanations_bn[q.id]) : null);
    }));
  } catch (e) {
    setStatus(firebaseErrorBn(e), 'error');
  }
}
main();
