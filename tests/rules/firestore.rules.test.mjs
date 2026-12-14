// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock)
// Reason: P1 rules test suite. Maps to spec v0.2 US1 acceptance 1–6, US2, US3 and the
// 10 negative fixtures in 07-synthetic-data-plan. Runs only on the local emulator.
import { describe, it, beforeAll, beforeEach, afterAll, expect } from 'vitest';
import { assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { setup, loadSeed, as, anon, put } from './helpers.mjs';
import { ADMIN_UID, GROUPS, sid } from '../../seed/data.mjs';

const ST = () => firebase.firestore.FieldValue.serverTimestamp();
const MIN = 60 * 1000;
const PAID = GROUPS.paidHscY2[0]; // student01, hsc-y2, paid
const PAID_Y1 = GROUPS.paidHscY1[0]; // student13, hsc-y1, paid
const PENDING = GROUPS.pending[0];
const EXPIRED = GROUPS.expiredHscY2[0];
const OTHER = GROUPS.paidOtherBatch[0]; // honours, paid

let env;
beforeAll(async () => { env = await setup(); });
afterAll(async () => { await env?.cleanup(); });
beforeEach(async () => { await loadSeed(env); });

describe('US1 acceptance 1 — paid student sees questions, never the key', () => {
  // P6 F1: questions of a live exam open only after the student's own attempt has started.
  const begin = (uid) => as(env, uid).doc(`attempts/ex-live_${uid}`)
    .set({ examId: 'ex-live', uid, status: 'in_progress', startedAt: ST(), answers: {} });
  it('student with a running attempt reads and lists live exam questions', async () => {
    const db = as(env, sid(2)); // seed: ex-live attempt in progress, started 5 min ago
    await assertSucceeds(db.doc('exams/ex-live/questions/q01').get());
    await assertSucceeds(db.collection('exams/ex-live/questions').get());
  });
  it('paid HSC 1st-year student starts, then reads live exam questions (exam open to both batches)', async () => {
    await assertSucceeds(begin(PAID_Y1));
    await assertSucceeds(as(env, PAID_Y1).doc('exams/ex-live/questions/q01').get());
  });
  it('P6 NEG: paid student cannot read live questions before starting an attempt', async () => {
    await assertFails(as(env, PAID).doc('exams/ex-live/questions/q01').get());
    await assertFails(as(env, PAID).collection('exams/ex-live/questions').get());
  });
  it('P6 NEG: questions close when the personal time limit (+60s) is over', async () => {
    const uid = GROUPS.paidHscY2[11];
    await put(env, `attempts/ex-live_${uid}`, { examId: 'ex-live', uid, status: 'in_progress', startedAt: new Date(Date.now() - 22 * MIN), answers: {} });
    await assertFails(as(env, uid).doc('exams/ex-live/questions/q01').get());
  });
  it('P6 NEG: questions close after the student submits', async () => {
    const uid = GROUPS.paidHscY2[2];
    await assertSucceeds(begin(uid));
    await assertSucceeds(as(env, uid).doc(`attempts/ex-live_${uid}`).update({ status: 'submitted', submittedAt: ST() }));
    await assertFails(as(env, uid).doc('exams/ex-live/questions/q01').get());
  });
  it('NEG: paid student cannot read the answer key of a live exam', async () => {
    await assertFails(as(env, PAID).doc('examKeys/ex-live').get());
  });
  it('NEG: paid student cannot read questions of an upcoming exam', async () => {
    await assertFails(as(env, PAID).doc('exams/ex-upcoming/questions/q01').get());
  });
  it('NEG: paid student cannot read questions of a closed, unreleased exam', async () => {
    await assertFails(as(env, PAID).doc('exams/ex-closed/questions/q01').get());
  });
});

describe('US1 acceptance 2 — start, autosave, submit, lock', () => {
  const start = (db, uid, examId = 'ex-live') =>
    db.doc(`attempts/${examId}_${uid}`).set({ examId, uid, status: 'in_progress', startedAt: ST(), answers: {} });

  it('paid student starts, autosaves, submits; then attempt is locked', async () => {
    const uid = GROUPS.paidHscY2[2];
    const db = as(env, uid);
    await assertSucceeds(start(db, uid));
    const ref = db.doc(`attempts/ex-live_${uid}`);
    await assertSucceeds(ref.update({ answers: { q01: 1, q02: 2 } }));
    await assertSucceeds(ref.update({ answers: { q01: 1, q02: 2, q03: 0 }, status: 'submitted', submittedAt: ST() }));
    await assertFails(ref.update({ answers: { q01: 3 } }));
    await assertFails(ref.update({ status: 'in_progress' }));
  });
  it('NEG: attempt id must be examId_uid (no random-id second attempts)', async () => {
    const uid = GROUPS.paidHscY2[3];
    await assertFails(as(env, uid).doc(`attempts/random-${uid}`).set({ examId: 'ex-live', uid, status: 'in_progress', startedAt: ST(), answers: {} }));
  });
  it('NEG: second attempt on the same exam is denied', async () => {
    const uid = GROUPS.paidHscY2[4];
    const db = as(env, uid);
    await assertSucceeds(start(db, uid));
    await db.doc(`attempts/ex-live_${uid}`).update({ status: 'submitted', submittedAt: ST() });
    await assertFails(start(db, uid));
  });
  it('NEG: client cannot fake startedAt', async () => {
    const uid = GROUPS.paidHscY2[5];
    await assertFails(as(env, uid).doc(`attempts/ex-live_${uid}`).set({
      examId: 'ex-live', uid, status: 'in_progress', startedAt: new Date(Date.now() - 60 * MIN), answers: {},
    }));
  });
  it('NEG: cannot start with pre-filled answers or extra fields', async () => {
    const uid = GROUPS.paidHscY2[6];
    const ref = as(env, uid).doc(`attempts/ex-live_${uid}`);
    await assertFails(ref.set({ examId: 'ex-live', uid, status: 'in_progress', startedAt: ST(), answers: { q01: 1 } }));
    await assertFails(ref.set({ examId: 'ex-live', uid, status: 'in_progress', startedAt: ST(), answers: {}, score: 10 }));
  });
  it('NEG: cannot start an attempt directly as submitted', async () => {
    const uid = GROUPS.paidHscY2[7];
    await assertFails(as(env, uid).doc(`attempts/ex-live_${uid}`).set({ examId: 'ex-live', uid, status: 'submitted', startedAt: ST(), answers: {} }));
  });
  it('NEG: more answers than questions is denied', async () => {
    const uid = GROUPS.paidHscY2[8];
    const db = as(env, uid);
    await assertSucceeds(start(db, uid));
    const many = Object.fromEntries(Array.from({ length: 11 }, (_, i) => [`q${i + 1}`, 0]));
    await assertFails(db.doc(`attempts/ex-live_${uid}`).update({ answers: many }));
  });
  it('NEG: cannot start an upcoming exam or a closed exam', async () => {
    const uid = GROUPS.paidHscY2[9];
    await assertFails(start(as(env, uid), uid, 'ex-upcoming'));
    await assertFails(start(as(env, uid), uid, 'ex-closed'));
  });
  it('NEG: cannot submit with a fake submittedAt', async () => {
    const uid = GROUPS.paidHscY2[10];
    const db = as(env, uid);
    await assertSucceeds(start(db, uid));
    // CI fix (Claude · claude-opus-5-5 · 2026-12-14 15:10 Asia/Dhaka): a client "now" can land in the same
    // millisecond as the server's request.time on a fast runner and pass the rule, so the fake time is clearly off.
    await assertFails(db.doc(`attempts/ex-live_${uid}`).update({ status: 'submitted', submittedAt: new Date(Date.now() - 60_000) }));
    await assertFails(db.doc(`attempts/ex-live_${uid}`).update({ status: 'submitted', submittedAt: new Date(Date.now() + 60_000) }));
  });
});

describe('US1 acceptance 3 — result: own score and batch average only', () => {
  it('student reads own released attempt and the exam (with batch average)', async () => {
    const db = as(env, PAID);
    await assertSucceeds(db.doc(`attempts/ex-released_${PAID}`).get());
    const exam = await assertSucceeds(db.doc('exams/ex-released').get());
    expect(exam.data().stats.count).toBe(15);
  });
  it('student reads the key after release when they attempted', async () => {
    await assertSucceeds(as(env, PAID).doc('examKeys/ex-released').get());
  });
  it('student lists only own attempts', async () => {
    await assertSucceeds(as(env, PAID).collection('attempts').where('uid', '==', PAID).get());
    await assertFails(as(env, PAID).collection('attempts').get());
  });
  it('student can check own not-yet-started attempt (missing doc)', async () => {
    const snap = await assertSucceeds(as(env, PAID).doc(`attempts/ex-upcoming_${PAID}`).get());
    expect(snap.exists).toBe(false);
  });
  it('NEG: student cannot probe another student missing attempt', async () => {
    await assertFails(as(env, PAID).doc(`attempts/ex-upcoming_${GROUPS.paidHscY2[1]}`).get());
    await assertFails(as(env, PAID).doc(`attempts/ex-upcoming_x_${PAID}`).get());
  });
  it('NEG: student cannot read another student attempt', async () => {
    await assertFails(as(env, PAID).doc(`attempts/ex-released_${GROUPS.paidHscY2[1]}`).get());
  });
  it('NEG: key of a closed but unreleased exam stays hidden even after attempting', async () => {
    await assertFails(as(env, PAID).doc('examKeys/ex-closed').get());
  });
  it('NEG: key after release is hidden from a student who did not attempt', async () => {
    await assertFails(as(env, PAID_Y1).doc('examKeys/ex-released').get());
  });
  it('P6: released questions open to attempters only', async () => {
    await assertSucceeds(as(env, PAID).doc('exams/ex-released/questions/q01').get());
    const uid = GROUPS.paidHscY2[11];
    await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc(`attempts/ex-released_${uid}`).delete());
    await assertFails(as(env, uid).doc('exams/ex-released/questions/q01').get());
  });
});

describe('US1 acceptance 4 — unpaid, pending, other batch denied', () => {
  it('NEG: pending user cannot read exams or questions', async () => {
    await assertFails(as(env, PENDING).doc('exams/ex-live').get());
    await assertFails(as(env, PENDING).doc('exams/ex-live/questions/q01').get());
  });
  it('NEG: expired student cannot read live questions or start an attempt', async () => {
    const db = as(env, EXPIRED);
    await assertSucceeds(db.doc('exams/ex-live').get()); // may see exam exists ("access off")
    await assertFails(db.doc('exams/ex-live/questions/q01').get());
    await assertFails(db.doc(`attempts/ex-live_${EXPIRED}`).set({ examId: 'ex-live', uid: EXPIRED, status: 'in_progress', startedAt: ST(), answers: {} }));
  });
  it('NEG: paid student of another batch cannot see the exam, questions or start', async () => {
    const db = as(env, OTHER);
    await assertFails(db.doc('exams/ex-live').get());
    await assertFails(db.doc('exams/ex-live/questions/q01').get());
    await assertFails(db.doc(`attempts/ex-live_${OTHER}`).set({ examId: 'ex-live', uid: OTHER, status: 'in_progress', startedAt: ST(), answers: {} }));
  });
  it('NEG: signed-in user with no profile gets nothing', async () => {
    await assertFails(as(env, 'stranger').doc('exams/ex-live').get());
    await assertFails(as(env, 'stranger').doc('exams/ex-live/questions/q01').get());
  });
  it('NEG: draft exam is hidden from students', async () => {
    await put(env, 'exams/ex-draft', { title_bn: '[নমুনা] খসড়া', batchIds: ['hsc-y2-2027'], status: 'draft', startAt: new Date(Date.now() - MIN), endAt: new Date(Date.now() + 60 * MIN), durationMin: 20, questionCount: 10 });
    await put(env, 'exams/ex-draft/questions/q01', { order: 1, stem_bn: 'x', options_bn: ['a', 'b', 'c', 'd'] });
    await assertFails(as(env, PAID).doc('exams/ex-draft').get());
    await assertFails(as(env, PAID).doc('exams/ex-draft/questions/q01').get());
  });
  it('student list query on own batch exams is allowed; unfiltered list is denied', async () => {
    await assertSucceeds(as(env, PAID).collection('exams').where('batchIds', 'array-contains', 'hsc-y2-2027').where('status', 'in', ['scheduled', 'released']).get());
    await assertFails(as(env, PAID).collection('exams').get());
  });
});

describe('US1 acceptance 5 — late submit denied (deadline + 60s grace)', () => {
  it('NEG: submit after startedAt + duration + 60s is denied', async () => {
    const uid = GROUPS.paidHscY2[11];
    await put(env, `attempts/ex-live_${uid}`, { examId: 'ex-live', uid, status: 'in_progress', startedAt: new Date(Date.now() - 22 * MIN), answers: {} });
    const ref = as(env, uid).doc(`attempts/ex-live_${uid}`);
    await assertFails(ref.update({ status: 'submitted', submittedAt: ST() }));
    await assertFails(ref.update({ answers: { q01: 1 } }));
  });
  it('submit inside the 60s grace is allowed', async () => {
    const uid = GROUPS.paidHscY2[11];
    await put(env, `attempts/ex-live_${uid}`, { examId: 'ex-live', uid, status: 'in_progress', startedAt: new Date(Date.now() - 20 * MIN - 20 * 1000), answers: {} });
    await assertSucceeds(as(env, uid).doc(`attempts/ex-live_${uid}`).update({ status: 'submitted', submittedAt: ST() }));
  });
  it('NEG: timed-out attempt in a closed exam cannot be submitted', async () => {
    await assertFails(as(env, sid(10)).doc(`attempts/ex-closed_${sid(10)}`).update({ status: 'submitted', submittedAt: ST() }));
  });
  it('student whose paidUntil passed mid-exam can still finish', async () => {
    const uid = sid(2); // has a live in-progress attempt in seed
    await put(env, `users/${uid}`, { role: 'student', batchId: 'hsc-y2-2027', paidUntil: new Date(Date.now() - MIN), displayName: 'x', email: `${uid}@example.test` });
    await assertSucceeds(as(env, uid).doc(`attempts/ex-live_${uid}`).update({ status: 'submitted', submittedAt: ST() }));
  });
  it('P6: student whose paidUntil passed mid-exam can still reload the questions', async () => {
    const uid = sid(2);
    await put(env, `users/${uid}`, { role: 'student', batchId: 'hsc-y2-2027', paidUntil: new Date(Date.now() - MIN), displayName: 'x', email: `${uid}@example.test` });
    await assertSucceeds(as(env, uid).doc('exams/ex-live/questions/q01').get());
  });
  it('P6 NEG: exam endAt + 60s closes autosave even when personal time is left', async () => {
    const uid = sid(2);
    await put(env, 'exams/ex-live', { title_bn: '[নমুনা] x', batchIds: ['hsc-y2-2027'], status: 'scheduled', startAt: new Date(Date.now() - 30 * MIN), endAt: new Date(Date.now() - 2 * MIN), durationMin: 20, questionCount: 10 });
    await put(env, `attempts/ex-live_${uid}`, { examId: 'ex-live', uid, status: 'in_progress', startedAt: new Date(Date.now() - 5 * MIN), answers: {} });
    await assertFails(as(env, uid).doc(`attempts/ex-live_${uid}`).update({ answers: { q01: 1 } }));
    await assertFails(as(env, uid).doc('exams/ex-live/questions/q01').get());
  });
  it('P6 NEG: no answer change after the teacher releases or grades', async () => {
    const uid = sid(2);
    const ref = as(env, uid).doc(`attempts/ex-live_${uid}`);
    await assertSucceeds(as(env, ADMIN_UID).doc(`attempts/ex-live_${uid}`).update({ score: 1, correctCount: 1, gradedAt: ST() }));
    await assertFails(ref.update({ answers: { q01: 2 } }));
    await put(env, `attempts/ex-live_${uid}`, { examId: 'ex-live', uid, status: 'in_progress', startedAt: new Date(Date.now() - 5 * MIN), answers: {} });
    await assertSucceeds(as(env, ADMIN_UID).doc('exams/ex-live').update({ status: 'released' }));
    await assertFails(ref.update({ answers: { q01: 2 } }));
    await assertFails(ref.update({ status: 'submitted', submittedAt: ST() }));
  });
});

describe('US1 acceptance 6 — no self-write of score, role or paidUntil', () => {
  it('NEG: student cannot write own score', async () => {
    await assertFails(as(env, PAID).doc(`attempts/ex-released_${PAID}`).update({ score: 10 }));
    await assertFails(as(env, sid(2)).doc(`attempts/ex-live_${sid(2)}`).update({ score: 10 }));
  });
  it('NEG: student cannot make self admin or extend paidUntil or change batch', async () => {
    const ref = as(env, PAID).doc(`users/${PAID}`);
    await assertFails(ref.update({ role: 'admin' }));
    await assertFails(ref.update({ paidUntil: new Date(Date.now() + 365 * 24 * 60 * MIN) }));
    await assertFails(ref.update({ batchId: 'hons-y3-2026' }));
  });
  it('student can change own display name only', async () => {
    await assertSucceeds(as(env, PAID).doc(`users/${PAID}`).update({ displayName: 'শিক্ষার্থী (নতুন নাম)' }));
  });
  it('NEG: student cannot read other users or list users', async () => {
    await assertFails(as(env, PAID).doc(`users/${GROUPS.paidHscY2[1]}`).get());
    await assertFails(as(env, PAID).collection('users').get());
  });
  it('NEG: student cannot write payments, exams, keys, questions, articles, index', async () => {
    const db = as(env, PAID);
    await assertFails(db.doc('payments/x').set({ uid: PAID, amountBDT: 1 }));
    await assertFails(db.doc('exams/ex-live').update({ endAt: new Date(Date.now() + 999 * MIN) }));
    await assertFails(db.doc('examKeys/ex-live').set({ answers: {} }));
    await assertFails(db.doc('exams/ex-live/questions/q99').set({ stem_bn: 'x' }));
    await assertFails(db.doc('articles/x').set({ status: 'published' }));
    await assertFails(db.doc('siteIndex/articles').set({ items: [] }));
  });
});

describe('payments — own only', () => {
  it('student reads and lists own payments', async () => {
    const db = as(env, PAID);
    const snap = await assertSucceeds(db.collection('payments').where('uid', '==', PAID).get());
    expect(snap.size).toBeGreaterThan(0);
    await assertSucceeds(db.doc(snap.docs[0].ref.path).get());
  });
  it('NEG: student cannot read another student payment or list all', async () => {
    const all = await env.withSecurityRulesDisabled(async (ctx) => (await ctx.firestore().collection('payments').where('uid', '==', GROUPS.paidHscY2[1]).get()).docs[0].id);
    await assertFails(as(env, PAID).doc(`payments/${all}`).get());
    await assertFails(as(env, PAID).collection('payments').get());
  });
});

describe('US2 — public articles and links', () => {
  it('anyone reads the site index (1 read per list page)', async () => {
    await assertSucceeds(anon(env).doc('siteIndex/articles').get());
    await assertSucceeds(anon(env).doc('siteIndex/links').get());
  });
  it('anyone reads a published article and link', async () => {
    await assertSucceeds(anon(env).doc('articles/art-01').get());
    await assertSucceeds(anon(env).doc('links/link-01').get());
  });
  it('NEG: draft article and draft link are hidden from the public and students', async () => {
    await assertFails(anon(env).doc('articles/art-11').get());
    await assertFails(anon(env).doc('links/link-15').get());
    await assertFails(as(env, PAID).doc('articles/art-12').get());
  });
  it('public list query filtered to published is allowed; unfiltered is denied', async () => {
    await assertSucceeds(anon(env).collection('articles').where('status', '==', 'published').get());
    await assertFails(anon(env).collection('articles').get());
  });
  it('NEG: anonymous visitor cannot read exams, batches or users', async () => {
    await assertFails(anon(env).doc('exams/ex-live').get());
    await assertFails(anon(env).doc('batches/hsc-y2-2027').get());
    await assertFails(anon(env).doc(`users/${PAID}`).get());
  });
});

describe('first login — self-registration', () => {
  it('new user creates own profile as pending', async () => {
    const db = as(env, 'newbie');
    await assertSucceeds(db.doc('users/newbie').set({ displayName: 'নতুন (নমুনা)', email: 'newbie@example.test', role: 'pending', createdAt: ST() }));
  });
  it('NEG: new user cannot self-create as student/admin or with paidUntil/batch', async () => {
    const ref = as(env, 'newbie').doc('users/newbie');
    await assertFails(ref.set({ displayName: 'x', email: 'newbie@example.test', role: 'student', createdAt: ST() }));
    await assertFails(ref.set({ displayName: 'x', email: 'newbie@example.test', role: 'admin', createdAt: ST() }));
    await assertFails(ref.set({ displayName: 'x', email: 'newbie@example.test', role: 'pending', createdAt: ST(), paidUntil: new Date(Date.now() + 9e9) }));
    await assertFails(ref.set({ displayName: 'x', email: 'newbie@example.test', role: 'pending', createdAt: ST(), batchId: 'hsc-y2-2027' }));
  });
  it('NEG: cannot create a profile for someone else or with another email', async () => {
    await assertFails(as(env, 'newbie').doc('users/other').set({ displayName: 'x', email: 'newbie@example.test', role: 'pending', createdAt: ST() }));
    await assertFails(as(env, 'newbie').doc('users/newbie').set({ displayName: 'x', email: 'someone@example.test', role: 'pending', createdAt: ST() }));
  });
});

describe('US3 — admin (teacher)', () => {
  it('admin approves a pending user, sets batch and paidUntil', async () => {
    await assertSucceeds(as(env, ADMIN_UID).doc(`users/${PENDING}`).update({
      role: 'student', level: 'hsc', year: 2, batchId: 'hsc-y2-2027',
      paidUntil: new Date(Date.now() + 30 * 24 * 60 * MIN), approvedAt: ST(), approvedBy: ADMIN_UID,
    }));
  });
  it('admin records a payment, publishes an article, rebuilds the index', async () => {
    const db = as(env, ADMIN_UID);
    await assertSucceeds(db.doc('payments/pay-new').set({ uid: PAID, amountBDT: 500, method: 'cash', refLast4: '0000' }));
    await assertSucceeds(db.doc('payments/pay-bk').set({ uid: PAID, amountBDT: 500, method: 'bkash', refLast4: '2H1L' })); // P6 F5
    await assertSucceeds(db.doc('articles/art-11').update({ status: 'published' }));
    await assertSucceeds(db.doc('siteIndex/articles').set({ items: [] }));
  });
  it('admin reads keys and all attempts, grades and releases', async () => {
    const db = as(env, ADMIN_UID);
    await assertSucceeds(db.doc('examKeys/ex-closed').get());
    await assertSucceeds(db.collection('attempts').where('examId', '==', 'ex-closed').get());
    await assertSucceeds(db.doc(`attempts/ex-closed_${PAID}`).update({ score: 7, correctCount: 7, gradedAt: ST() }));
    await assertSucceeds(db.doc('exams/ex-closed').update({ status: 'released', resultsReleasedAt: ST(), stats: { avg: 7, count: 9 } }));
    await assertSucceeds(as(env, PAID).doc('examKeys/ex-closed').get()); // key opens after release
  });
  it('NEG: admin cannot silently change a student answers through the grading path', async () => {
    await assertFails(as(env, ADMIN_UID).doc(`attempts/ex-closed_${PAID}`).update({ answers: { q01: 0 }, score: 10 }));
  });
  it('P4 NEG: payment with a full transaction id is denied even for admin', async () => {
    await assertFails(as(env, ADMIN_UID).doc('payments/pay-bad').set({ uid: PAID, amountBDT: 500, method: 'bkash', refLast4: '8K3J2H1L' }));
  });
  it('P6 NEG: payment update with a full TrxID, lowercase, or an extra field is denied', async () => {
    const db = as(env, ADMIN_UID);
    await assertSucceeds(db.doc('payments/pay-u').set({ uid: PAID, amountBDT: 500, method: 'bkash', refLast4: '2H1L' }));
    await assertFails(db.doc('payments/pay-u').update({ refLast4: '8K3J2H1L' }));
    await assertFails(db.doc('payments/pay-u').update({ refLast4: '2h1l' }));
    await assertFails(db.doc('payments/pay-u').update({ fullTrxId: '8K3J2H1L' }));
    await assertFails(db.doc('payments/pay-x').set({ uid: PAID, amountBDT: 500, method: 'bkash', refLast4: '', phone: 'not-stored' }));
  });
  it('P6 NEG: only the admin may delete anything', async () => {
    const db = as(env, PAID);
    for (const path of [`attempts/ex-released_${PAID}`, `users/${PAID}`, 'exams/ex-live', 'examKeys/ex-live', 'articles/art-01', 'siteIndex/articles', 'links/link-01'])
      await assertFails(db.doc(path).delete());
    await assertSucceeds(as(env, ADMIN_UID).doc(`attempts/ex-released_${PAID}`).delete());
  });
  it('P6 NEG: anonymous visitor cannot read keys, attempts or payments, or write anything', async () => {
    const db = anon(env);
    await assertFails(db.doc('examKeys/ex-released').get());
    await assertFails(db.doc(`attempts/ex-released_${PAID}`).get());
    await assertFails(db.collection('payments').get());
    await assertFails(db.doc('articles/art-x').set({ title_bn: 'x', status: 'published' }));
    await assertFails(db.doc(`users/${PAID}`).update({ role: 'admin' }));
    await assertFails(db.doc('attempts/ex-live_anon').set({ examId: 'ex-live', uid: 'anon', status: 'in_progress', startedAt: ST(), answers: {} }));
  });
  it('P6 NEG: display name over 80 characters or not text is denied', async () => {
    const ref = as(env, PAID).doc(`users/${PAID}`);
    await assertFails(ref.update({ displayName: 'ক'.repeat(81) }));
    await assertFails(ref.update({ displayName: 42 }));
    await assertSucceeds(ref.update({ displayName: 'ক'.repeat(80) }));
  });
  it('P4: admin saves an https link; NEG: http and javascript links are denied', async () => {
    const db = as(env, ADMIN_UID);
    await assertSucceeds(db.doc('links/link-new').set({ title_bn: 'ভিডিও', url: 'https://www.youtube.com/watch?v=EXAMPLE', status: 'published' }));
    await assertFails(db.doc('links/link-http').set({ title_bn: 'x', url: 'http://example.com', status: 'published' }));
    await assertFails(db.doc('links/link-js').set({ title_bn: 'x', url: 'javascript:alert(1)', status: 'published' }));
  });
  it('P4: admin creates an exam with questions and key, and lists pending users', async () => {
    const db = as(env, ADMIN_UID);
    await assertSucceeds(db.doc('exams/ex-new').set({ title_bn: 'নতুন', batchIds: ['hsc-y1-2028'], status: 'draft' }));
    await assertSucceeds(db.doc('exams/ex-new/questions/q01').set({ order: 1, stem_bn: 'প্রশ্ন', options_bn: ['ক', 'খ', 'গ', 'ঘ'], marks: 1 }));
    await assertSucceeds(db.doc('examKeys/ex-new').set({ answers: { q01: 1 }, explanations_bn: { q01: '' } }));
    await assertSucceeds(db.collection('users').where('role', '==', 'pending').get());
  });
  it('P4 NEG: a paid student cannot do any teacher-page write', async () => {
    const db = as(env, PAID);
    await assertFails(db.doc(`users/${PENDING}`).update({ role: 'student', batchId: 'hsc-y2-2027' }));
    await assertFails(db.doc('payments/pay-self').set({ uid: PAID, amountBDT: 1, method: 'cash', refLast4: '' }));
    await assertFails(db.doc('links/link-x').set({ title_bn: 'x', url: 'https://example.com', status: 'published' }));
    await assertFails(db.doc('exams/ex-x').set({ title_bn: 'x', batchIds: ['hsc-y2-2027'], status: 'scheduled' }));
    await assertFails(db.doc('exams/ex-live').update({ status: 'released' }));
    await assertFails(db.doc(`attempts/ex-released_${PAID}`).update({ score: 10 }));
    await assertFails(db.collection('users').where('role', '==', 'pending').get());
  });
});
