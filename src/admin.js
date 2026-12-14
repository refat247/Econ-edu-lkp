// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:50 Asia/Dhaka (corrected clock)
// Reason: P4 teacher (admin) page: approve students, record payments (sets paidUntil), write articles/links
// (rebuilds the public index), make exams with questions and answer key, grade and release results.
// Every write is also checked by firestore.rules (isAdmin); this page is only the convenient front.
import {
  collection, doc, getDoc, getDocs, query, where, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { db } from './firebase.js';
import { requireUser, $, el, bnNum, fmtTime, toDate, setStatus, firebaseErrorBn } from './common.js';
import { LEVEL_BN } from './ui.js';
import { renderMarkdown } from './markdown.js';
import {
  extendPaid, checkPayment, gradeAttempts, articleIndex, linkIndex, linkKind, makeId, readingMinutes, checkExam,
  normRef, toDhakaInput, fromDhakaInput, canReleaseAt,
} from './admin-logic.js';
// P6 fixes (Claude · claude-opus-5-5 · 2026-12-13 00:44 Asia/Dhaka · Reason: Gemini review F5, F7, F10, F11):
// TrxID letters, Dhaka-pinned exam times, 1–12 months, release only after end + 60 s and only once, bigger tap targets.

const METHOD_BN = { bkash: 'bKash', nagad: 'Nagad', cash: 'নগদ হাতে', other: 'অন্য' };
const STATUS_BN = { draft: 'খসড়া', published: 'প্রকাশিত', scheduled: 'নির্ধারিত', released: 'ফল প্রকাশিত' };
const OPTION_BN = ['ক', 'খ', 'গ', 'ঘ'];
let me = null;
let batches = {};

const say = (text, kind = 'ok') => { setStatus(text, kind); window.scrollTo({ top: 0 }); };
const fail = (e) => { console.warn(e); say(firebaseErrorBn(e), 'error'); };

// Group খ C9 (Claude · claude-opus-5-5 · 2026-12-14 04:10 Asia/Dhaka): when a teacher form has mistakes, a summary box at the
// top of that form lists each one; pressing a line moves to the field. The short line in #status stays as before.
const BN_DIGIT = { '০': 0, '১': 1, '২': 2, '৩': 3, '৪': 4, '৫': 5, '৬': 6, '৭': 7, '৮': 8, '৯': 9 };
const fromBn = (t) => Number([...t].map((c) => (c in BN_DIGIT ? BN_DIGIT[c] : c)).join(''));
function fieldFor(form, text) {
  const q = text.match(/^প্রশ্ন ([০-৯]+):/);
  if (q) return form.querySelectorAll('#questions-edit .qedit [name=stem]')[fromBn(q[1]) - 1] || null;
  const rules = [
    [/batch/, '[name=batch]'], [/শেষের সময়/, '[name=end]'], [/শুরু ও শেষ/, '[name=start]'],
    [/মিনিট|পরীক্ষার সময়/, '[name=duration]'], [/অন্তত একটি প্রশ্ন|সর্বোচ্চ/, '#add-question'],
    [/টাকার/, '[name=amount]'], [/কীভাবে/, '[name=method]'], [/Transaction/, '[name=ref]'], [/মাস/, '[name=months]'],
    [/https|ঠিকানা/, '[name=url]'], [/লেখা অনেক বড়/, '[name=body]'], [/নাম|শিরোনাম/, '[name=title]'],
  ];
  for (const [re, sel] of rules) if (re.test(text)) return form.querySelector(sel);
  return null;
}
function clearErrors(form) {
  form.querySelector(':scope > .error-summary')?.remove();
  form.querySelectorAll('[aria-invalid=true]').forEach((x) => x.removeAttribute('aria-invalid'));
}
function showErrors(form, errs) {
  say(errs.join('। '), 'warn');
  clearErrors(form);
  const box = el('div', { class: 'error-summary', role: 'alert', tabindex: '-1', 'data-testid': 'error-summary' },
    el('h3', {}, `${bnNum(errs.length)}টি জিনিস ঠিক করুন`),
    el('ul', {}, ...errs.map((t) => {
      const target = fieldFor(form, t);
      if (target && target.tagName !== 'BUTTON') target.setAttribute('aria-invalid', 'true');
      return el('li', {}, target
        ? el('button', { type: 'button', class: 'link', onclick: () => { target.scrollIntoView({ block: 'center' }); target.focus(); } }, t)
        : t);
    })));
  form.prepend(box);
  box.focus();
}
const pad = (n) => String(n).padStart(2, '0');
const toInput = toDhakaInput;
const fromInput = fromDhakaInput;
const field = (label, control) => el('label', {}, el('span', {}, label), control);
// P7 #5 (Writer: Claude · claude-opus-5-5 · 2026-12-14 06:10 Asia/Dhaka · Reason: read-only review 2026-12-14):
// one tap = one write. A second tap while a form is saving is ignored and its submit button stays off.
async function once(form, work) {
  if (form.dataset.busy === 'yes') return;
  const btn = form.querySelector('button[type=submit]');
  form.dataset.busy = 'yes';
  if (btn) btn.disabled = true;
  try { await work(); } finally { form.dataset.busy = ''; if (btn) btn.disabled = false; }
}
const onSubmitOnce = (form, handler) => form.addEventListener('submit', (ev) => { ev.preventDefault(); once(form, () => handler(ev)); });
const select = (name, options, value) => el('select', { name }, ...Object.entries(options).map(([v, t]) => el('option', { value: v, selected: v === value }, t)));

// ---------------- tabs ----------------
function openTab(name) {
  for (const s of document.querySelectorAll('[data-section]')) s.hidden = s.dataset.section !== name;
  for (const b of document.querySelectorAll('[data-tab]')) b.setAttribute('aria-pressed', String(b.dataset.tab === name));
  history.replaceState(null, '', `#${name}`);
}

// ---------------- students ----------------
async function loadStudents() {
  const [pend, studs] = await Promise.all([
    getDocs(query(collection(db, 'users'), where('role', '==', 'pending'))),
    getDocs(query(collection(db, 'users'), where('role', '==', 'student'))),
  ]);
  const batchOpts = Object.fromEntries(Object.entries(batches).map(([id, b]) => [id, b.name_bn]));
  $('#pending-list').replaceChildren(...(pend.empty ? [el('li', { class: 'muted' }, 'কেউ অপেক্ষায় নেই।')] : pend.docs.map((d) => {
    const u = d.data();
    const pick = select('batchId', { '': 'batch বেছে নিন', ...batchOpts }, '');
    return el('li', { class: 'card', 'data-user': d.id },
      el('h3', {}, u.displayName || ''), el('p', { class: 'muted' }, u.email || ''),
      field('Batch', pick),
      el('button', { type: 'button', class: 'btn primary', onclick: () => approve(d.id, pick.value) }, 'অনুমোদন দিন'));
  })));

  const rows = studs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (a.displayName || '').localeCompare(b.displayName || '', 'bn'));
  const now = new Date();
  $('#student-count').textContent = `${bnNum(rows.length)} জন ছাত্র, এর মধ্যে access চালু ${bnNum(rows.filter((r) => toDate(r.paidUntil) > now).length)} জনের`;
  $('#student-list').replaceChildren(...rows.map((u) => {
    const until = toDate(u.paidUntil);
    const on = until && until > now;
    return el('li', { class: 'card', 'data-user': u.id },
      el('div', { class: 'card-head' }, el('h3', {}, u.displayName || ''), el('span', { class: `badge ${on ? 'live' : 'upcoming'}` }, on ? 'access চালু' : 'access বন্ধ')),
      el('p', { class: 'muted' }, `${batches[u.batchId]?.name_bn || 'batch নেই'} · ${until ? `${on ? 'চলবে' : 'শেষ হয়েছে'} ${fmtTime(until)}` : 'এখনো টাকা লেখা হয়নি'}`),
      paymentForm(u));
  }));
}

async function approve(uid, batchId) {
  const b = batches[batchId];
  if (!b) { say('আগে batch বেছে নিন।', 'warn'); return; }
  try {
    await updateDoc(doc(db, 'users', uid), {
      role: 'student', level: b.level, year: b.year, batchId, paidUntil: null,
      approvedAt: serverTimestamp(), approvedBy: me.uid,
    });
    say('অনুমোদন দেওয়া হয়েছে। টাকা লিখলে পরীক্ষার access চালু হবে।');
    await loadStudents();
  } catch (e) { fail(e); }
}

function paymentForm(u) {
  const f = el('form', { class: 'stack', 'data-pay': u.id },
    field('টাকা (৳)', el('input', { name: 'amount', inputmode: 'numeric', required: true })),
    field('কীভাবে দিয়েছে', select('method', METHOD_BN, 'bkash')),
    field('Transaction ID-র শেষ ৪টি অক্ষর/সংখ্যা (না থাকলে খালি)', el('input', { name: 'ref', maxlength: '4', autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false' })),
    field('কত মাসের জন্য', select('months', Object.fromEntries(Array.from({ length: 12 }, (_, i) => i + 1).map((m) => [String(m), `${bnNum(m)} মাস`])), '1')),
    field('নোট (ইচ্ছা হলে)', el('input', { name: 'note', maxlength: '200' })),
    el('button', { class: 'btn primary', type: 'submit' }, 'জমা লিখুন'));
  onSubmitOnce(f, async () => {
    const fd = new FormData(f);
    const p = { amountBDT: Number(String(fd.get('amount')).trim()), method: fd.get('method'), refLast4: normRef(fd.get('ref')), months: Number(fd.get('months')) };
    const errs = checkPayment(p);
    if (errs.length) { showErrors(f, errs); return; }
    clearErrors(f);
    const { coversFrom, coversTo } = extendPaid(u.paidUntil, new Date(), p.months);
    try {
      const batch = writeBatch(db);
      batch.set(doc(collection(db, 'payments')), {
        uid: u.id, amountBDT: p.amountBDT, method: p.method, refLast4: p.refLast4, paidOn: serverTimestamp(),
        coversFrom: Timestamp.fromDate(coversFrom), coversTo: Timestamp.fromDate(coversTo),
        note_bn: String(fd.get('note') || '').slice(0, 200), recordedBy: me.uid, createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', u.id), { paidUntil: Timestamp.fromDate(coversTo) });
      await batch.commit();
      say(`${u.displayName}: জমা লেখা হয়েছে, access চলবে ${fmtTime(coversTo)} পর্যন্ত।`);
      await loadStudents();
    } catch (e) { fail(e); }
  });
  return el('details', {}, el('summary', {}, 'টাকা জমা লিখুন'), f);
}

// ---------------- articles & links ----------------
async function rebuild(name) {
  const snap = await getDocs(collection(db, name));
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const items = name === 'articles' ? articleIndex(rows) : linkIndex(rows);
  await setDoc(doc(db, 'siteIndex', name), { items, updatedAt: serverTimestamp() });
  return rows;
}

async function loadContent() {
  const [arts, links] = await Promise.all([getDocs(collection(db, 'articles')), getDocs(collection(db, 'links'))]);
  $('#admin-articles').replaceChildren(...arts.docs.map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (toDate(b.updatedAt) || 0) - (toDate(a.updatedAt) || 0))
    .map((a) => el('li', { class: 'card', 'data-article': a.id },
      el('div', { class: 'card-head' }, el('h3', {}, a.title_bn), el('span', { class: `badge ${a.status === 'published' ? 'live' : ''}` }, STATUS_BN[a.status])),
      el('button', { type: 'button', class: 'link', onclick: () => editArticle(a) }, 'সম্পাদনা'))));
  $('#admin-links').replaceChildren(...links.docs.map((d) => ({ id: d.id, ...d.data() }))
    .map((l) => el('li', { class: 'card', 'data-link': l.id },
      el('div', { class: 'card-head' }, el('h3', {}, l.title_bn), el('span', { class: `badge ${l.status === 'published' ? 'live' : ''}` }, STATUS_BN[l.status])),
      el('p', { class: 'muted' }, l.url || ''),
      el('button', { type: 'button', class: 'link', onclick: () => editLink(l) }, 'সম্পাদনা'))));
}

function editArticle(a = {}) {
  const f = $('#article-form');
  f.reset();
  clearErrors(f);
  f.elements.id.value = a.id || '';
  f.elements.title.value = a.title_bn || '';
  f.elements.summary.value = a.summary_bn || '';
  f.elements.level.value = a.level || 'hsc';
  f.elements.tags.value = (a.chapterTags || []).join(', ');
  f.elements.body.value = a.body_md || '';
  f.elements.status.value = a.status || 'draft';
  f.hidden = false;
  $('#article-preview').replaceChildren();
  f.elements.title.focus();
}

async function saveArticle(ev) {
  ev.preventDefault();
  const f = ev.target;
  const v = (k) => String(f.elements[k].value || '').trim();
  const body = f.elements.body.value;
  const aErrs = [];
  if (!v('title')) aErrs.push('লেখার শিরোনাম দিন');
  if (new Blob([body]).size > 200000) aErrs.push('লেখা অনেক বড় (২০০ KB-এর বেশি)। দুই ভাগে ভাগ করুন');
  if (aErrs.length) { showErrors(f, aErrs); return; }
  clearErrors(f);
  try {
    let id = v('id');
    let existing = null;
    if (id) existing = (await getDoc(doc(db, 'articles', id))).data() || null;
    else {
      id = makeId('art', v('title'));
      if ((await getDoc(doc(db, 'articles', id))).exists()) id = makeId('art', '', Date.now());
    }
    const status = v('status') === 'published' ? 'published' : 'draft';
    await setDoc(doc(db, 'articles', id), {
      slug: id, title_bn: v('title'), summary_bn: v('summary'), body_md: body,
      level: ['hsc', 'honours', 'all'].includes(v('level')) ? v('level') : 'all',
      chapterTags: v('tags').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10),
      coverImage: existing?.coverImage || null, readingMinutes: readingMinutes(body), status,
      publishedAt: status === 'published' ? (existing?.publishedAt || serverTimestamp()) : (existing?.publishedAt || null),
      updatedAt: serverTimestamp(), authorUid: me.uid,
    });
    await rebuild('articles');
    f.hidden = true;
    say(status === 'published' ? 'লেখা প্রকাশ হয়েছে; public তালিকায় দেখা যাবে।' : 'খসড়া রাখা হয়েছে; public-এ দেখা যাবে না।');
    await loadContent();
  } catch (e) { fail(e); }
}

function editLink(l = {}) {
  const f = $('#link-form');
  f.reset();
  clearErrors(f);
  f.elements.id.value = l.id || '';
  f.elements.title.value = l.title_bn || '';
  f.elements.url.value = l.url || '';
  f.elements.level.value = l.level || 'all';
  f.elements.note.value = l.note_bn || '';
  f.elements.status.value = l.status || 'published';
  f.hidden = false;
  f.elements.title.focus();
}

async function saveLink(ev) {
  ev.preventDefault();
  const f = ev.target;
  const v = (k) => String(f.elements[k].value || '').trim();
  const kind = linkKind(v('url'));
  const lErrs = [];
  if (!v('title')) lErrs.push('লিংকের নাম দিন');
  if (!kind) lErrs.push('ঠিকানা https:// দিয়ে শুরু হতে হবে (যেমন https://www.youtube.com/...)');
  if (lErrs.length) { showErrors(f, lErrs); return; }
  clearErrors(f);
  try {
    const id = v('id') || makeId('link', '', Date.now());
    const prev = v('id') ? (await getDoc(doc(db, 'links', id))).data() : null;
    await setDoc(doc(db, 'links', id), {
      title_bn: v('title'), url: new URL(v('url')).href, kind,
      level: ['hsc', 'honours', 'all'].includes(v('level')) ? v('level') : 'all', chapterTags: prev?.chapterTags || [],
      note_bn: v('note'), status: v('status') === 'draft' ? 'draft' : 'published', createdAt: prev?.createdAt || serverTimestamp(),
    });
    await rebuild('links');
    f.hidden = true;
    say('লিংক রাখা হয়েছে।');
    await loadContent();
  } catch (e) { fail(e); }
}

// ---------------- exams ----------------
function questionBox(q = {}, i = 0) {
  const name = `ans-${Math.random().toString(36).slice(2, 8)}`;
  const box = el('fieldset', { class: 'qedit' },
    el('legend', {}, 'প্রশ্ন'),
    field('প্রশ্ন', el('textarea', { name: 'stem', rows: '2' }, q.stem_bn || '')),
    ...OPTION_BN.map((o, k) => el('div', { class: 'opt-edit' },
      el('label', { class: 'tick', title: `${o} সঠিক` },
        el('input', { type: 'radio', name, value: String(k), checked: q.answer === k, 'aria-label': `${o} সঠিক` })),
      el('input', { name: `opt${k}`, placeholder: `উত্তর ${o}`, value: q.options_bn?.[k] || '' }))),
    field('ব্যাখ্যা (ফল প্রকাশের পর ছাত্ররা দেখবে)', el('input', { name: 'expl', value: q.explanation || '' })),
    el('button', { type: 'button', class: 'link', onclick: () => { box.remove(); renumber(); } }, 'এই প্রশ্ন বাদ দিন'));
  box.dataset.qid = q.id || '';
  void i;
  return box;
}
function renumber() {
  [...document.querySelectorAll('#questions-edit .qedit')].forEach((b, i) => { b.querySelector('legend').textContent = `প্রশ্ন ${bnNum(i + 1)} (সঠিক উত্তরে টিক দিন)`; });
}
function readQuestions() {
  return [...document.querySelectorAll('#questions-edit .qedit')].map((b) => {
    const checked = b.querySelector('input[type=radio]:checked');
    return {
      stem_bn: b.querySelector('[name=stem]').value.trim(),
      options_bn: OPTION_BN.map((_, k) => b.querySelector(`[name=opt${k}]`).value.trim()),
      answer: checked ? Number(checked.value) : undefined,
      explanation: b.querySelector('[name=expl]').value.trim(),
    };
  });
}

async function loadExams() {
  const snap = await getDocs(collection(db, 'exams'));
  const now = new Date();
  const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => toDate(b.startAt) - toDate(a.startAt));
  $('#admin-exams').replaceChildren(...rows.map((e) => {
    const s = toDate(e.startAt); const t = toDate(e.endAt);
    const editable = e.status === 'draft' || s > now;
    const canRelease = canReleaseAt(e, now);
    const waitGrace = e.status === 'scheduled' && t <= now && !canRelease;
    const live = e.status === 'scheduled' && s <= now && now <= t;
    return el('li', { class: 'card', 'data-exam': e.id },
      el('div', { class: 'card-head' }, el('h3', {}, e.title_bn), el('span', { class: `badge ${live ? 'live' : e.status === 'released' ? 'released' : ''}` }, live ? 'চলছে' : STATUS_BN[e.status])),
      el('p', { class: 'muted' }, `${(e.batchIds || []).map((b) => batches[b]?.name_bn || b).join(', ')} · ${fmtTime(s)} থেকে ${fmtTime(t)} · ${bnNum(e.questionCount || 0)} প্রশ্ন, ${bnNum(e.durationMin)} মিনিট`),
      e.stats ? el('p', { 'data-testid': 'exam-stats' }, `গড় ${bnNum(e.stats.avg)}, ${bnNum(e.stats.count)} জন`) : null,
      editable ? el('button', { type: 'button', class: 'btn', onclick: () => editExam(e) }, 'সম্পাদনা') : null,
      canRelease ? el('button', { type: 'button', class: 'btn primary', onclick: (ev) => release(e, ev.currentTarget) }, 'নম্বর দিয়ে ফল প্রকাশ') : null,
      waitGrace ? el('p', { class: 'muted' }, 'শেষ মুহূর্তের জমা নেওয়ার জন্য ১ মিনিট পর ফল প্রকাশ করা যাবে।') : null,
      live ? el('p', { class: 'muted' }, 'পরীক্ষা চলাকালীন প্রশ্ন বদলানো যায় না; শেষ হলে ফল প্রকাশ করা যাবে।') : null);
  }));
}

async function editExam(e = null) {
  const f = $('#exam-form');
  f.reset();
  clearErrors(f);
  f.elements.id.value = e?.id || '';
  f.elements.title.value = e?.title_bn || '';
  for (const c of f.querySelectorAll('[name=batch]')) c.checked = (e?.batchIds || []).includes(c.value);
  const start = e ? toDate(e.startAt) : new Date(Date.now() + 24 * 3600e3);
  f.elements.start.value = toInput(start);
  f.elements.end.value = toInput(e ? toDate(e.endAt) : new Date(start.getTime() + 2 * 3600e3));
  f.elements.duration.value = String(e?.durationMin || 30);
  f.elements.negative.value = String(e?.negativeMark || 0);
  f.elements.status.value = e?.status === 'scheduled' ? 'scheduled' : 'draft';
  const list = $('#questions-edit');
  list.replaceChildren();
  if (e) {
    const [qs, key] = await Promise.all([getDocs(collection(db, 'exams', e.id, 'questions')), getDoc(doc(db, 'examKeys', e.id))]);
    const k = key.data() || { answers: {}, explanations_bn: {} };
    qs.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => a.order - b.order)
      .forEach((q, i) => list.append(questionBox({ ...q, answer: k.answers[q.id], explanation: k.explanations_bn?.[q.id] }, i)));
  } else list.append(questionBox());
  renumber();
  f.hidden = false;
  f.elements.title.focus();
}

async function saveExam(ev) {
  ev.preventDefault();
  const f = ev.target;
  const batchIds = [...f.querySelectorAll('[name=batch]:checked')].map((c) => c.value);
  const data = {
    title_bn: f.elements.title.value.trim(), batchIds,
    startAt: fromInput(f.elements.start.value), endAt: fromInput(f.elements.end.value),
    durationMin: Number(f.elements.duration.value), questions: readQuestions(),
  };
  const errs = checkExam(data);
  if (errs.length) { showErrors(f, errs); return; }
  clearErrors(f);
  const id = f.elements.id.value || `ex-${Date.now().toString(36)}`;
  try {
    if (f.elements.id.value) {
      const cur = (await getDoc(doc(db, 'exams', id))).data();
      if (cur && cur.status !== 'draft' && toDate(cur.startAt) <= new Date()) { say('পরীক্ষা শুরু হয়ে গেছে; এখন প্রশ্ন বদলানো যাবে না।', 'warn'); return; }
    }
    const first = batches[batchIds[0]] || {};
    const batch = writeBatch(db);
    const old = f.elements.id.value ? await getDocs(collection(db, 'exams', id, 'questions')) : { docs: [] };
    const keep = new Set(data.questions.map((_, i) => `q${pad(i + 1)}`));
    for (const d of old.docs) if (!keep.has(d.id)) batch.delete(d.ref);
    const answers = {}; const explanations_bn = {};
    data.questions.forEach((q, i) => {
      const qId = `q${pad(i + 1)}`;
      batch.set(doc(db, 'exams', id, 'questions', qId), { order: i + 1, stem_bn: q.stem_bn, options_bn: q.options_bn, marks: 1 });
      answers[qId] = q.answer;
      explanations_bn[qId] = q.explanation || '';
    });
    batch.set(doc(db, 'examKeys', id), { answers, explanations_bn });
    batch.set(doc(db, 'exams', id), {
      title_bn: data.title_bn, level: first.level || 'hsc', year: first.year || null, batchIds, chapterTags: [],
      startAt: Timestamp.fromDate(data.startAt), endAt: Timestamp.fromDate(data.endAt), durationMin: data.durationMin,
      questionCount: data.questions.length, marksPerQuestion: 1, negativeMark: Number(f.elements.negative.value) || 0,
      shuffle: true, status: f.elements.status.value === 'scheduled' ? 'scheduled' : 'draft',
      resultsReleasedAt: null, stats: null, createdBy: me.uid,
    });
    await batch.commit();
    f.hidden = true;
    say(f.elements.status.value === 'scheduled' ? 'পরীক্ষা নির্ধারিত হয়েছে; সেই batch-এর ছাত্ররা তালিকায় দেখবে।' : 'পরীক্ষা খসড়া হিসেবে রাখা হয়েছে; ছাত্ররা দেখবে না।');
    await loadExams();
  } catch (e) { fail(e); }
}

let releasing = false;
async function release(e, btn) {
  if (releasing) return;
  if (!canReleaseAt(e, new Date())) { say('পরীক্ষা শেষ হওয়ার ১ মিনিট পর ফল প্রকাশ করা যাবে।', 'warn'); return; }
  if (!window.confirm(`"${e.title_bn}"-এর ফল প্রকাশ করবেন? প্রকাশের পর ছাত্ররা নিজের নম্বর, সঠিক উত্তর আর ব্যাখ্যা দেখবে। এটা ফেরানো যায় না।`)) return;
  releasing = true;
  if (btn) { btn.disabled = true; btn.textContent = 'ফল প্রকাশ হচ্ছে…'; }
  say('নম্বর দেওয়া হচ্ছে, page বন্ধ করবেন না…', 'info');
  try {
    const [key, atts] = await Promise.all([
      getDoc(doc(db, 'examKeys', e.id)),
      getDocs(query(collection(db, 'attempts'), where('examId', '==', e.id))),
    ]);
    const rows = atts.docs.map((d) => ({ id: d.id, ...d.data() }));
    const { graded, stats } = gradeAttempts(rows, key.data()?.answers || {}, e);
    for (let i = 0; i < graded.length || i === 0; i += 400) {
      const batch = writeBatch(db);
      for (const g of graded.slice(i, i + 400)) batch.update(doc(db, 'attempts', g.id), { score: g.score, correctCount: g.correctCount, gradedAt: serverTimestamp() });
      if (i + 400 >= graded.length) batch.update(doc(db, 'exams', e.id), { status: 'released', resultsReleasedAt: serverTimestamp(), stats });
      await batch.commit();
    }
    say(`ফল প্রকাশ হয়েছে: ${bnNum(stats.count)} জনের নম্বর দেওয়া হয়েছে, গড় ${bnNum(stats.avg)}।`);
    await loadExams();
  } catch (err) { fail(err); if (btn) { btn.disabled = false; btn.textContent = 'নম্বর দিয়ে ফল প্রকাশ'; } }
  finally { releasing = false; }
}

// ---------------- start ----------------
(async () => {
  const { user, profile } = await requireUser();
  if (profile.role !== 'admin') {
    $('#notice').textContent = 'এই page শুধু শিক্ষকের জন্য।';
    $('#notice').hidden = false;
    return;
  }
  me = { uid: user.uid };
  try {
    const bs = await getDocs(collection(db, 'batches'));
    batches = Object.fromEntries(bs.docs.map((d) => [d.id, d.data()]));
    $('#batch-boxes').replaceChildren(...Object.entries(batches).map(([id, b]) =>
      el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'batch', value: id }), b.name_bn)));
    for (const sel of document.querySelectorAll('select[name=level]')) {
      sel.replaceChildren(...Object.entries(LEVEL_BN).map(([v, t]) => el('option', { value: v }, t)));
    }
    $('#tabs').hidden = false;
    for (const b of document.querySelectorAll('[data-tab]')) b.addEventListener('click', () => openTab(b.dataset.tab));
    $('#new-article').addEventListener('click', () => editArticle());
    $('#new-link').addEventListener('click', () => editLink());
    $('#new-exam').addEventListener('click', () => editExam());
    $('#add-question').addEventListener('click', () => { $('#questions-edit').append(questionBox()); renumber(); });
    onSubmitOnce($('#article-form'), saveArticle);
    onSubmitOnce($('#link-form'), saveLink);
    onSubmitOnce($('#exam-form'), saveExam);
    $('#preview').addEventListener('click', () => $('#article-preview').replaceChildren(renderMarkdown($('#article-form').elements.body.value)));
    for (const c of document.querySelectorAll('[data-cancel]')) c.addEventListener('click', () => { $(`#${c.dataset.cancel}`).hidden = true; });
    openTab(['students', 'content', 'exams'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'students');
    await Promise.all([loadStudents(), loadContent(), loadExams()]);
  } catch (e) { fail(e); }
})();
