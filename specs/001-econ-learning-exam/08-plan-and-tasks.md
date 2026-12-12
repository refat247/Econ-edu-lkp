> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: v0.2 freeze
> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock) · কারণ: spec-kit plan + build plan, owner approval-এর জন্য

# Implementation Plan v0.2 — owner approved 2026-12-12 23:17 (P1 চলছে; P7 আলাদা approval)

## Technical Context
- **Language**: HTML, CSS, vanilla JavaScript (ES modules)
- **Dependencies**: Firebase JS SDK (modular) — Auth, Firestore; markdown renderer (marked + DOMPurify) article-এর জন্য
- **Storage**: Cloud Firestore (একটি free database)
- **Testing**: Firebase Emulator + `@firebase/rules-unit-testing` (Node) + Playwright mobile smoke (360×740)
- **Platform**: Firebase Hosting (`*.web.app`), mobile browser; পরে PWA হতে পারে
- **Scale**: ~1,500 public reader, 15–45 paid ছাত্র, 1 admin
- **Constraints**: Spark plan only; no Cloud Functions/Storage/SMS

## Constitution Check
Free-tier ✔ · Rules-as-security ✔ · Least data ✔ (Q8) · Test-first ✔ · Mobile বাংলা ✔ · Simplicity ✔ (no framework)

## Project Structure
```text
econ-edu-lkp/
├── public/            # index.html, article.html, links.html, login.html, exam.html, result.html, admin/
│   ├── assets/fonts/  # self-hosted Noto Sans/Serif Bengali (Fahim donor)
│   └── js/            # firebase-init.js, auth.js, articles.js, exam.js, admin/*.js
├── firestore.rules
├── firestore.indexes.json
├── firebase.json      # hosting headers (Fahim donor) + emulator config
├── seed/              # synthetic data seed script
├── tests/rules/       # rules-unit-testing
├── tests/e2e/         # Playwright
└── specs/001-econ-learning-exam/  # এই spec pack
```

## Build phases (প্রতিটি phase শেষে আপনাকে দেখাব)
| Phase | কী হবে | Done মানে |
|---|---|---|
| **P0** | আপনার grill উত্তর → spec v0.2 freeze → plan approve | আপনার "plan approved" |
| **P1** | Repo skeleton, emulator, rules + rules test, seed | সব negative case denied, positive allowed (self-check) |
| **P2 = P1 user story** | Login → pending/approve → paid ছাত্র exam দেয় → submit → admin release → score | Story 1-এর ৬টি acceptance Playwright-এ pass |
| **P3** | Public article + link (index doc), markdown render | Story 2 acceptance; ≤2 read/view মাপা |
| **P4** | Admin: article/link editor, ছাত্র approve, payment record, exam/question editor | Story 3 acceptance |
| **P5** | Design pass: Fahim typography + **unslop** (direction → ৯ pass) | 360px/1280px screenshot, আপনার পছন্দ |
| **P6** | Non-author review (অন্য AI) + PRR readiness | HOLD/GO recommendation |
| **P7 (L2, আলাদা approval)** | Teacher-এর Google account-এ Firebase project, real deploy, real ছাত্র | আপনার ও teacher-এর yes |

## unslop draft direction (P5-এ আপনাকে দেখিয়ে তবেই)
- **Product**: লক্ষ্মীপুরের HSC ও Honours ছাত্রদের জন্য বাংলায় অর্থনীতি পড়া ও paid MCQ পরীক্ষা
- **Character**: ধীরস্থির, যত্নশীল, ক্লাসরুমের মতো পরিচিত
- **World**: খাতার রুলটানা কাগজ, চক-বোর্ড, চাহিদা-যোগানের graph-এর কালি
- **Moments**: article-এর ভেতরের graph; result page-এ নিজের score-এর ছোট chart
- **Signature**: heading-এর নিচে হাতে আঁকা চাহিদা-যোগান রেখার মতো underline

## Tasks (P1–P2, spec-kit ধাঁচ; [P] = একসাথে করা যায়)
- T001 repo skeleton + firebase.json (emulator: auth, firestore, hosting)
- T002 [P] firestore.rules from sketch 06
- T003 [P] seed script (07 অনুযায়ী)
- T004 rules tests: users, payments, articles, links, siteIndex
- T005 rules tests: exams, questions, examKeys, attempts (সব negative fixture)
- T006 login page (Google + email/password) → users doc pending
- T007 exam list + exam take page (timer = server startedAt থেকে, autosave)
- T008 submit + lock
- T009 admin: approve student, set paidUntil (payment record সহ)
- T010 admin: release results (key পড়ে client-এ grade, score লেখা, stats)
- T011 result page (নিজের score, batch গড়, ব্যাখ্যা)
- T012 Playwright: Story 1 acceptance 1–6 at 360×740
- T013 self-check report + KOS tracker delta

## ঝুঁকি
- Admin-এর browser-এ grade হয়: teacher release না চাপলে result আসবে না (Q3 খ বাছলে Blaze লাগবে)।
- Hosting transfer limit পেরোলে site মাসের বাকি সময় বন্ধ থাকতে পারে (viral হলে)।
- Email/password-এ password reset দিনে ১৫০ email।
- ১৮-র নিচের ছাত্রদের data — real phase-এ teacher-এর সম্মতি নীতি লাগবে।
