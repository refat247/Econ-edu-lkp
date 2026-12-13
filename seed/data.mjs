// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock)
// Reason: deterministic SYNTHETIC seed for ECON-EDU-LKP (spec v0.2, 07-synthetic-data-plan).
// No real person, phone, email, payment number, college name or logo. Every title says [নমুনা].
// buildSeed(now) returns plain objects; Date values become Firestore Timestamps when written.

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const bn = (n) => String(n).padStart(2, '0').replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);

// tiny deterministic PRNG (mulberry32) so every run gives the same data
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const ADMIN_UID = 'admin-teacher';
export const sid = (i) => `student${String(i).padStart(2, '0')}`;

export const BATCHES = {
  'hsc-y2-2027': { name_bn: 'এইচএসসি ২য় বর্ষ (পরীক্ষা ২০২৭)', level: 'hsc', year: 2, active: true },
  'hsc-y1-2028': { name_bn: 'এইচএসসি ১ম বর্ষ (পরীক্ষা ২০২৮)', level: 'hsc', year: 1, active: true },
  'hons-y1-2026': { name_bn: 'অনার্স ১ম বর্ষ (২০২৬)', level: 'honours', year: 1, active: true },
  'hons-y3-2026': { name_bn: 'অনার্স ৩য় বর্ষ (২০২৬)', level: 'honours', year: 3, active: true },
};

// Student groups (24 total). Real distribution mirrored: 12 HSC 2nd year + 3 HSC 1st year paid.
export const GROUPS = {
  paidHscY2: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(sid),
  paidHscY1: [13, 14, 15].map(sid),
  pending: [16, 17, 18, 19].map(sid),
  expiredHscY2: [20, 21, 22].map(sid),
  paidOtherBatch: [23, 24].map(sid), // hons-y1, paid: proves batch isolation
};

const ARTICLE_TOPICS = [
  ['hsc', 'চাহিদা ও চাহিদা বিধি', ['demand']],
  ['hsc', 'যোগান ও বাজার ভারসাম্য', ['supply', 'equilibrium']],
  ['hsc', 'চাহিদার স্থিতিস্থাপকতা', ['elasticity']],
  ['hsc', 'উৎপাদন ও উৎপাদনের উপকরণ', ['production']],
  ['hsc', 'অর্থ ও ব্যাংক ব্যবস্থার প্রাথমিক ধারণা', ['money']],
  ['hsc', 'বাংলাদেশের কৃষি অর্থনীতি', ['bd-economy']],
  ['honours', 'ভোক্তার আচরণ ও উপযোগ', ['consumer']],
  ['honours', 'পূর্ণ প্রতিযোগিতামূলক বাজার', ['market-structure']],
  ['honours', 'একচেটিয়া বাজার', ['market-structure']],
  ['honours', 'জাতীয় আয় পরিমাপ', ['national-income']],
  ['all', 'মুদ্রাস্ফীতি কী (খসড়া)', ['inflation']],
  ['all', 'বাজেট পড়ার নিয়ম (খসড়া)', ['budget']],
];

export function buildSeed(now = new Date()) {
  const t = now.getTime();
  const r = rng(20261212);
  const at = (ms) => new Date(t + ms);

  // ---------- users ----------
  const users = {
    [ADMIN_UID]: {
      displayName: 'শিক্ষক (নমুনা)', email: 'teacher@example.test', role: 'admin',
      createdAt: at(-60 * DAY),
    },
  };
  const mk = (uid, extra) => {
    const n = Number(uid.slice(-2));
    users[uid] = {
      displayName: `শিক্ষার্থী ${bn(n)} (নমুনা)`,
      email: `${uid}@example.test`,
      createdAt: at(-(40 - n) * DAY),
      ...extra,
    };
  };
  const approved = { approvedAt: at(-20 * DAY), approvedBy: ADMIN_UID };
  for (const u of GROUPS.paidHscY2) mk(u, { role: 'student', level: 'hsc', year: 2, batchId: 'hsc-y2-2027', paidUntil: at(25 * DAY), ...approved });
  for (const u of GROUPS.paidHscY1) mk(u, { role: 'student', level: 'hsc', year: 1, batchId: 'hsc-y1-2028', paidUntil: at(25 * DAY), ...approved });
  for (const u of GROUPS.pending) mk(u, { role: 'pending' });
  for (const u of GROUPS.expiredHscY2) mk(u, { role: 'student', level: 'hsc', year: 2, batchId: 'hsc-y2-2027', paidUntil: at(-3 * DAY), ...approved });
  for (const u of GROUPS.paidOtherBatch) mk(u, { role: 'student', level: 'honours', year: 1, batchId: 'hons-y1-2026', paidUntil: at(25 * DAY), ...approved });

  // ---------- payments (~30) ----------
  const payments = {};
  const methods = ['bkash', 'nagad', 'cash'];
  let p = 0;
  const pay = (uid, monthsAgo) => {
    p += 1;
    const coversFrom = at(-(monthsAgo + 1) * 30 * DAY + 25 * DAY);
    payments[`pay-${String(p).padStart(3, '0')}`] = {
      uid,
      amountBDT: [300, 400, 500, 600, 800][Math.floor(r() * 5)], // sample amounts, not a real fee
      method: methods[Math.floor(r() * 3)],
      refLast4: String(Math.floor(r() * 10000)).padStart(4, '0'),
      paidOn: coversFrom,
      coversFrom,
      coversTo: new Date(coversFrom.getTime() + 30 * DAY),
      note_bn: 'নমুনা হিসাব',
      recordedBy: ADMIN_UID,
      createdAt: coversFrom,
    };
  };
  for (const u of [...GROUPS.paidHscY2, ...GROUPS.paidHscY1, ...GROUPS.paidOtherBatch]) pay(u, 0);
  for (const u of GROUPS.paidHscY2) pay(u, 1);
  for (const u of GROUPS.expiredHscY2) pay(u, 1);
  for (const u of GROUPS.paidHscY1.slice(0, 1)) pay(u, 1);

  // ---------- articles (12, 2 drafts) ----------
  const articles = {};
  ARTICLE_TOPICS.forEach(([level, title, tags], i) => {
    const id = `art-${String(i + 1).padStart(2, '0')}`;
    const draft = i >= 10;
    articles[id] = {
      slug: id, title_bn: `[নমুনা] ${title}`,
      summary_bn: `${title} বিষয়ে সংক্ষিপ্ত নমুনা লেখা।`,
      body_md: `## ${title}\n\nএটি **নমুনা** লেখা। শিক্ষক পরে আসল লেখা দেবেন।\n\n### মূল কথা\n- প্রথম কথা\n- দ্বিতীয় কথা\n\n> মনে রাখুন: এটি *নমুনা* উদাহরণ।\n\nআরও পড়ুন: [নমুনা উৎস](https://example.com/econ)\n`,
      level, chapterTags: tags, coverImage: null, readingMinutes: 4 + (i % 5),
      status: draft ? 'draft' : 'published',
      publishedAt: draft ? null : at(-(30 - i) * DAY), updatedAt: at(-(30 - i) * DAY), authorUid: ADMIN_UID,
    };
  });

  // ---------- links (15, 2 drafts) ----------
  const links = {};
  for (let i = 1; i <= 15; i++) {
    const id = `link-${String(i).padStart(2, '0')}`;
    const yt = i % 3 === 0;
    links[id] = {
      title_bn: `[নমুনা] দরকারি ${yt ? 'ভিডিও' : 'ওয়েবসাইট'} ${bn(i)}`,
      url: yt ? `https://www.youtube.com/watch?v=EXAMPLE${String(i).padStart(4, '0')}` : `https://example.com/econ/${i}`,
      kind: yt ? 'youtube' : 'website', level: i % 2 ? 'hsc' : 'honours', chapterTags: [],
      note_bn: 'নমুনা লিংক', status: i > 13 ? 'draft' : 'published', createdAt: at(-i * DAY),
    };
  }

  // ---------- siteIndex (1 read per list page) ----------
  const siteIndex = {
    articles: {
      items: Object.entries(articles).filter(([, a]) => a.status === 'published')
        .map(([id, a]) => ({ id, slug: a.slug, title_bn: a.title_bn, summary_bn: a.summary_bn, level: a.level, chapterTags: a.chapterTags, publishedAt: a.publishedAt })),
      updatedAt: now,
    },
    links: {
      items: Object.entries(links).filter(([, l]) => l.status === 'published')
        .map(([id, l]) => ({ id, title_bn: l.title_bn, url: l.url, kind: l.kind, level: l.level })),
      updatedAt: now,
    },
  };

  // ---------- exams (4) + questions (40) + keys ----------
  const examDefs = {
    'ex-upcoming': { title_bn: '[নমুনা] মাসিক পরীক্ষা: উৎপাদন', batchIds: ['hsc-y2-2027'], startAt: at(2 * DAY), endAt: at(2 * DAY + 2 * 60 * MIN), status: 'scheduled' },
    'ex-live': { title_bn: '[নমুনা] সাপ্তাহিক পরীক্ষা: চাহিদা ও যোগান', batchIds: ['hsc-y2-2027', 'hsc-y1-2028'], startAt: at(-30 * MIN), endAt: at(90 * MIN), status: 'scheduled' },
    'ex-closed': { title_bn: '[নমুনা] সাপ্তাহিক পরীক্ষা: স্থিতিস্থাপকতা', batchIds: ['hsc-y2-2027'], startAt: at(-1 * DAY - 2 * 60 * MIN), endAt: at(-1 * DAY), status: 'scheduled' },
    'ex-released': { title_bn: '[নমুনা] মাসিক পরীক্ষা: বাজার', batchIds: ['hsc-y2-2027'], startAt: at(-7 * DAY - 2 * 60 * MIN), endAt: at(-7 * DAY), status: 'released' },
  };
  const exams = {};
  const questions = {};
  const examKeys = {};
  for (const [examId, d] of Object.entries(examDefs)) {
    exams[examId] = {
      ...d, level: 'hsc', year: 2, chapterTags: [], durationMin: 20, questionCount: 10,
      marksPerQuestion: 1, negativeMark: 0, shuffle: true,
      resultsReleasedAt: d.status === 'released' ? at(-6 * DAY) : null, stats: null, createdBy: ADMIN_UID,
    };
    questions[examId] = {};
    const answers = {};
    const explanations_bn = {};
    for (let q = 1; q <= 10; q++) {
      const qId = `q${String(q).padStart(2, '0')}`;
      questions[examId][qId] = {
        order: q,
        stem_bn: `[নমুনা] প্রশ্ন ${bn(q)}: দাম বাড়লে সাধারণত চাহিদার পরিমাণ কী হয়?`,
        options_bn: ['বাড়ে', 'কমে', 'একই থাকে', 'বলা যায় না'],
        marks: 1,
      };
      answers[qId] = Math.floor(r() * 4);
      explanations_bn[qId] = 'নমুনা ব্যাখ্যা।';
    }
    examKeys[examId] = { answers, explanations_bn };
  }

  // ---------- attempts (~26) ----------
  const attempts = {};
  const submitted = (examId, uid, startOffset, grade) => {
    const e = exams[examId];
    const startedAt = new Date(e.startAt.getTime() + startOffset);
    const ans = {};
    let correct = 0;
    for (const qId of Object.keys(questions[examId])) {
      const pick = r() < 0.65 ? examKeys[examId].answers[qId] : Math.floor(r() * 4);
      ans[qId] = pick;
      if (pick === examKeys[examId].answers[qId]) correct += 1;
    }
    attempts[`${examId}_${uid}`] = {
      examId, uid, status: 'submitted', startedAt, answers: ans,
      submittedAt: new Date(startedAt.getTime() + 15 * MIN),
      ...(grade ? { score: correct, correctCount: correct, gradedAt: e.resultsReleasedAt } : {}),
    };
    return correct;
  };
  const scores = [];
  for (const u of [...GROUPS.paidHscY2, ...GROUPS.expiredHscY2]) scores.push(submitted('ex-released', u, 5 * MIN, true));
  // Group খ C1 (Claude · claude-opus-5-5 · 2026-12-14 03:50 Asia/Dhaka): student01 left the last question blank, so the
  // result page shows all three labels (সঠিক / ভুল / উত্তর দেওয়া হয়নি). The random sequence above is unchanged.
  {
    const a = attempts[`ex-released_${sid(1)}`];
    if (a.answers.q10 === examKeys['ex-released'].answers.q10) { a.score -= 1; a.correctCount -= 1; scores[0] -= 1; }
    delete a.answers.q10;
  }
  exams['ex-released'].stats = { avg: Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10, count: scores.length };
  for (const u of GROUPS.paidHscY2.slice(0, 9)) submitted('ex-closed', u, 10 * MIN, false);
  // timed-out attempt: started, never submitted
  attempts[`ex-closed_${sid(10)}`] = { examId: 'ex-closed', uid: sid(10), status: 'in_progress', startedAt: at(-1 * DAY - 60 * MIN), answers: { q01: 1 } };
  // live attempt in progress
  attempts[`ex-live_${sid(2)}`] = { examId: 'ex-live', uid: sid(2), status: 'in_progress', startedAt: at(-5 * MIN), answers: { q01: 0, q02: 3 } };

  return { users, batches: BATCHES, payments, articles, links, siteIndex, exams, questions, examKeys, attempts };
}

// Flatten to [path, data] pairs for writers.
export function seedDocs(seed) {
  const out = [];
  for (const col of ['users', 'batches', 'payments', 'articles', 'links', 'siteIndex', 'exams', 'examKeys', 'attempts']) {
    for (const [id, data] of Object.entries(seed[col])) out.push([`${col}/${id}`, data]);
  }
  for (const [examId, qs] of Object.entries(seed.questions)) {
    for (const [qId, data] of Object.entries(qs)) out.push([`exams/${examId}/questions/${qId}`, data]);
  }
  return out;
}
