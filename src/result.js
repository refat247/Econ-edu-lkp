// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock) · Reason: P2 result page (own score + batch average)
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import { db } from './firebase.js';
import { $, el, bnNum, param, requireUser, setStatus, firebaseErrorBn } from './common.js';

const LETTERS = ['ক', 'খ', 'গ', 'ঘ'];

async function main() {
  const { user } = await requireUser();
  const id = param('id');
  try {
    const exam = (await getDoc(doc(db, 'exams', id))).data();
    $('#title').textContent = exam.title_bn;
    if (exam.status !== 'released') { setStatus('ফল এখনো প্রকাশ হয়নি। শিক্ষক প্রকাশ করলে এখানে দেখা যাবে।'); return; }
    const aSnap = await getDoc(doc(db, 'attempts', `${id}_${user.uid}`));
    if (!aSnap.exists()) { setStatus('আপনি এই পরীক্ষা দেননি।'); return; }
    const a = aSnap.data();
    const total = exam.questionCount * (exam.marksPerQuestion || 1);
    $('#score').replaceChildren(
      el('div', { class: 'big', 'data-testid': 'my-score' }, a.score == null ? 'নম্বর এখনো বসানো হয়নি' : `${bnNum(a.score)} / ${bnNum(total)}`),
      exam.stats ? el('p', { 'data-testid': 'batch-avg' }, `ব্যাচের গড়: ${bnNum(exam.stats.avg)} (${bnNum(exam.stats.count)} জন)`) : null,
    );
    const [keySnap, qSnap] = await Promise.all([
      getDoc(doc(db, 'examKeys', id)),
      getDocs(collection(db, 'exams', id, 'questions')),
    ]);
    const key = keySnap.data();
    const qs = qSnap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((x, y) => x.order - y.order);
    $('#review').replaceChildren(...qs.map((q) => {
      const mine = a.answers?.[q.id];
      const right = key.answers[q.id];
      const ok = mine === right;
      return el('li', { class: `review ${ok ? 'ok' : 'wrong'}` },
        el('p', { class: 'stem' }, q.stem_bn),
        el('p', {}, `আপনার উত্তর: ${mine == null ? 'দেননি' : `${LETTERS[mine]}. ${q.options_bn[mine]}`}`),
        el('p', {}, `সঠিক উত্তর: ${LETTERS[right]}. ${q.options_bn[right]}`),
        key.explanations_bn?.[q.id] ? el('p', { class: 'muted' }, key.explanations_bn[q.id]) : null);
    }));
  } catch (e) {
    setStatus(firebaseErrorBn(e), 'error');
  }
}
main();
