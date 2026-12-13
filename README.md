> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock) · Reason: repo README for P1

# econ-edu-lkp

লক্ষ্মীপুরের HSC ও Honours ছাত্রদের জন্য বাংলায় অর্থনীতি পড়া (public) আর paid ছাত্রদের login করে MCQ পরীক্ষা।
Firebase free (Spark) plan: Hosting + Auth + Firestore, কোনো server code নেই।

**এখন যা আছে (P1):** Firestore security rules, synthetic seed, emulator-এ rules test। সব data নমুনা; কোনো আসল ছাত্রের তথ্য নেই। কোনো আসল Firebase project নেই, deploy হয়নি।

## চালানো (local only)

```bash
npm ci
npm test            # unit + rules (Firestore emulator, project demo-econ-lkp) + real-data guard
npm run seed        # emulator-এ নমুনা data বসিয়ে দেখা
```
Java 21+ আর Node 22 লাগে। `demo-` project id মানে কোনো Google account বা internet project লাগে না।

## Spec
`specs/001-econ-learning-exam/` — spec-kit ধাঁচে constitution, spec, data model, plan; grill-me round 1-এর সিদ্ধান্ত।

## নিয়ম
- Real data, real Firebase project, deploy: আলাদা owner approval (KOS ECON-EDU-LKP-2026, L2)।
- Rules বদলালে আগে test, তারপর rules (constitution principle 4)।

## P2 — browser test (ফোনের মাপ 360×740)
`npm run test:e2e` — emulator চালু করে synthetic seed দেয়, তারপর Playwright দিয়ে login → পরীক্ষা → জমা → ফল দেখা পরীক্ষা করে।
Playwright-এর নিজস্ব browser download না হলে অন্য Chromium-এর path দিন: `CHROMIUM_PATH=/path/to/chromium npm run test:e2e`।

## P3 ও P4 (Writer: Claude · claude-opus-5-5 · 2026-12-12 23:51 Asia/Dhaka)
- **P3 public:** `index.html`, `articles.html`, `article.html?id=…`, `links.html` — login ছাড়া। তালিকা = ১টি read (`siteIndex`), একটি লেখা = ১টি read। লেখা নিরাপদ Markdown-এ দেখায় (script ঢোকানো যায় না); শুধু https link দেখায়।
- **P4 শিক্ষকের page:** `admin.html` — ছাত্র অনুমোদন, টাকা জমা লেখা (paidUntil বাড়ে; transaction ID-র শুধু শেষ ৪ সংখ্যা), লেখা/লিংক প্রকাশ (public index নিজে আবার লেখে), পরীক্ষা ও প্রশ্ন বানানো, শেষ হওয়া পরীক্ষার নম্বর দিয়ে ফল প্রকাশ।
- Test: `npm test` (unit + rules + data scan) আর `npm run test:e2e` (public → student → admin ক্রমে)।

## P5 — চেহারা ও বাংলা font (Writer: Claude · claude-opus-5-5 · 2026-12-12 23:56 Asia/Dhaka (corrected clock) · Reason: P5 closeout)
- Noto Sans Bengali (SIL OFL 1.1) এখন এই site থেকেই আসে (`public/fonts/`), Google Fonts-এ কোনো request যায় না। শুধু দরকারি অক্ষরের অংশ (Bangla/Latin) load হয়।
- এক রঙের palette, light ও dark দুই mode; প্রতিটি লেখা-পটভূমি জোড়া WCAG AA 4.5:1 পার করে (`tests/unit/contrast.test.mjs`)।
- Keyboard focus ring, 44px-এর বড় চাপার জায়গা, বাছাই করা উত্তর রঙ দিয়ে বোঝা যায়।
- Test (self-check): unit 53/53, rules 56/56, data scan 0, e2e 18/18 (360×740)।

## P6 — independent review fixes (Writer: Claude · claude-opus-5-5 · 2026-12-13 00:50 Asia/Dhaka)

Reviewer: Gemini (run by the owner), verdict PASS-WITH-FIXES, findings F1–F12. Each finding was checked against the code first.

- **Fixed:** F1/F4 live questions open only to the student's own running attempt (no reading before starting; a student whose paid month ends mid-exam can still reload); F2 no answer change after release or grading, and the teacher's release button appears only after end + 60 s and locks while running; F3 composite index for the student exam list; F5 the last 4 characters of a transaction id may be letters (saved in capitals); F6 login `next` accepts pages with or without `.html`; F7 month-end clamp on the Dhaka calendar, exam times pinned to Dhaka, server clock also after a reload; F8 grading ignores inherited names; F9 answers also kept on the phone until submit; F10 months 1–12; F11 44 px tap targets, green "ok" status, no endless "loading" for pending users; F12 payments keep a fixed field list, released questions only for attempters, attempt id check by pattern.
- **Deferred (new feature, not a defect):** F10c edit a student's batch and view payment history on the teacher page.
- **Tests (self-check):** unit 69/69, rules 66/66 (10 new), data scan 0 findings, browser 19/19 at 360×740. Mutation check: removing the new F1 and F2 rule lines makes 5 rules tests fail.
- Still emulator only. No Firebase project, no deploy.

## P6 round 2 — re-check fixes (Writer: Claude · claude-opus-5-5 · 2026-12-13 01:10 Asia/Dhaka)

Reviewer: Gemini (run by the owner) re-checked 7bc57cf: PASS-WITH-FIXES, no new High. F1–F6, F8, F9, F11, F12 confirmed fixed; F7 partial because of R2-1. Each new finding was checked against the code first; all three held.

- **R2-1 (Medium):** the exam timer's server clock now asks for a fresh URL each time (no CDN copy) and adds the CDN `Age` header if a copy is still served, so a correct phone clock is no longer shifted by up to 5 minutes.
- **R2-2 (Low):** the data scan flagged the README words "TrxID characters"; a transaction id must now contain a digit to be flagged, and the README wording changed. `npm run check:data` passes again.
- **R2-3 (Low):** logging out removes that student's unsent answer copies from the phone (answers already autosaved stay on the server).
- **Test helper:** the e2e login helper now waits again when the login page's own redirect aborts the watched navigation (seen as a random `net::ERR_ABORTED`).
- **Tests (self-check):** unit 75/75 (6 new), rules 66/66, data scan 0 findings, browser 20/20 at 360×740 (1 new), 3 clean runs in a row. Mutation check: removing the Age line fails 2 unit tests; removing the logout clean-up fails the new browser test.
- Still emulator only. No Firebase project, no deploy.

<!-- Writer: Claude · model claude-opus-5-5 · 2026-12-14 04:19 Asia/Dhaka · Reason: licence credit for the design method used in group খ C10 -->
## Credits
- Design clean-up method: [unslop](https://github.com/heydamir/unslop) by heydamir (commit 896748a), CC BY 4.0. We followed its audit → direction → nine-pass order; no files were copied.
- Fonts: Noto Sans Bengali and Noto Serif Bengali, SIL Open Font License 1.1 (see `public/fonts/`).
