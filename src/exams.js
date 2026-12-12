// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock) · Reason: P2 exam list for a student
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './firebase.js';
import { $, el, bnNum, fmtTime, toDate, isPaid, requireUser, setStatus, firebaseErrorBn } from './common.js';

function examState(e, now) {
  if (e.status === 'released') return 'released';
  const s = toDate(e.startAt), end = toDate(e.endAt);
  if (now < s) return 'upcoming';
  if (now <= end) return 'live';
  return 'closed';
}
const LABEL = { upcoming: 'আসছে', live: 'চলছে', closed: 'শেষ, ফল অপেক্ষমাণ', released: 'ফল প্রকাশিত' };

async function main() {
  const { user, profile } = await requireUser();
  const list = $('#exam-list');
  if (profile.role === 'pending') {
    $('#notice').textContent = 'আপনার account শিক্ষকের অনুমোদনের অপেক্ষায় আছে। অনুমোদন হলে এখানে পরীক্ষা দেখা যাবে।';
    $('#notice').hidden = false;
    return;
  }
  if (profile.role === 'admin') {
    $('#notice').textContent = 'আপনি শিক্ষক (admin)। পরীক্ষা পরিচালনার page পরের ধাপে (P4) আসবে।';
    $('#notice').hidden = false;
    return;
  }
  const paid = isPaid(profile);
  const until = toDate(profile.paidUntil);
  $('#access').textContent = paid
    ? `পরীক্ষার access চালু আছে ${fmtTime(until)} পর্যন্ত।`
    : 'পরীক্ষার access এখন চালু নেই। শিক্ষকের সাথে কথা বলুন।';
  $('#access').dataset.kind = paid ? 'ok' : 'warn';

  try {
    const [examSnap, attemptSnap] = await Promise.all([
      getDocs(query(collection(db, 'exams'), where('batchIds', 'array-contains', profile.batchId), where('status', 'in', ['scheduled', 'released']))),
      getDocs(query(collection(db, 'attempts'), where('uid', '==', user.uid))),
    ]);
    const attempts = Object.fromEntries(attemptSnap.docs.map((d) => [d.data().examId, d.data()]));
    const now = new Date();
    const exams = examSnap.docs.map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => toDate(b.startAt) - toDate(a.startAt));
    if (!exams.length) { list.replaceChildren(el('p', {}, 'এখনো কোনো পরীক্ষা নেই।')); return; }
    list.replaceChildren(...exams.map((e) => {
      const st = examState(e, now);
      const a = attempts[e.id];
      let action;
      if (st === 'live' && a?.status === 'submitted') action = el('span', { class: 'muted' }, 'জমা দেওয়া হয়েছে');
      else if (st === 'live' && (paid || a)) action = el('a', { class: 'btn primary', href: `exam.html?id=${encodeURIComponent(e.id)}` }, a ? 'পরীক্ষা চালিয়ে যান' : 'পরীক্ষা দিন');
      else if (st === 'live') action = el('span', { class: 'muted' }, 'access চালু নেই');
      else if (st === 'released' && a) action = el('a', { class: 'btn', href: `result.html?id=${encodeURIComponent(e.id)}` }, 'ফল দেখুন');
      else if (st === 'released') action = el('span', { class: 'muted' }, 'আপনি এই পরীক্ষা দেননি');
      else if (st === 'upcoming') action = el('span', { class: 'muted' }, `শুরু ${fmtTime(toDate(e.startAt))}`);
      else action = el('span', { class: 'muted' }, a ? 'জমা হয়েছে, ফলের অপেক্ষা' : 'সময় শেষ');
      return el('li', { class: 'card', 'data-exam': e.id, 'data-state': st },
        el('div', { class: 'card-head' }, el('h2', {}, e.title_bn), el('span', { class: `badge ${st}` }, LABEL[st])),
        el('p', { class: 'muted' }, `${bnNum(e.questionCount)}টি প্রশ্ন · ${bnNum(e.durationMin)} মিনিট · ${fmtTime(toDate(e.startAt))} থেকে ${fmtTime(toDate(e.endAt))}`),
        action);
    }));
  } catch (e) {
    setStatus(firebaseErrorBn(e), 'error');
  }
}
main();
