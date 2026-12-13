> Writer: Claude · model claude-opus-5-5 · 2026-12-14 03:40 Asia/Dhaka · কারণ: owner-এর "হ্যাঁ" (2026-12-14 03:38) — group খ ও পরের সব code বদলের PASS/FAIL মাপকাঠি লেখা
> Writer: Claude · model claude-opus-5-5 · 2026-12-14 03:48 Asia/Dhaka · কারণ: owner-এর "Rubric freeze করো (v1.0 FROZEN)" (2026-12-14 03:47) — B3-তে font-এর উৎসের শর্ত যোগ, version FROZEN

# QUALITY RUBRIC — ECON-EDU-LKP (v1.0 FROZEN)

**Status:** v1.0 FROZEN — owner freeze করেছেন 2026-12-14 03:47 Asia/Dhaka। কোনো সারি বদলাতে আবার owner-এর "হ্যাঁ" লাগবে।
**Baseline:** `main` `cc8cfc3` — unit 84/84, rules 66/66, e2e 32/32, data scan 0 (self-check, 2026-12-13)।
**নিয়ম:** প্রতিটি সারি PASS না হলে কাজ "হয়েছে" বলা যাবে না। সব প্রমাণ self-check, যতক্ষণ না অন্য কেউ যাচাই করে।

## A. সব বদলের জন্য (সবসময়)

| ID | মাপকাঠি | কীভাবে মাপা হবে | PASS |
| --- | --- | --- | --- |
| A1 | আগের কোনো test ভাঙেনি | `npx vitest run tests/unit`, `npm run test:rules`, `npm run test:e2e` | baseline-এর সব test সবুজ, সংখ্যা কমেনি |
| A2 | কোনো আসল তথ্য নেই | `npm run check:data` | 0 finding |
| A3 | নিষিদ্ধ ফাইল ছোঁয়া হয়নি | `git diff --name-only cc8cfc3...HEAD` | `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `src/config.js`, `.env*` নেই |
| A4 | `main` অপরিবর্তিত | `git rev-parse origin/main` | `cc8cfc3` (বা owner-এর অনুমোদিত নতুন SHA) |
| A5 | প্রতিটি নতুন/বদলানো ফাইলে writer header | চোখে দেখা | model, Asia/Dhaka সময়, কারণ আছে |

## B. ফোন ও বাংলা

| ID | মাপকাঠি | কীভাবে মাপা হবে | PASS |
| --- | --- | --- | --- |
| B1 | 360px ফোনে কিছু পাতার বাইরে যায় না | Playwright 360×740, সব ৯টি page | `scrollWidth <= 360` সব page-এ |
| B2 | 320px ও 200% zoom-এ পড়া যায় | বিদ্যমান C14 test | সবুজ |
| B3 | বাংলা লেখা ঠিক font-এ | computed `font-family` | body: Noto Sans Bengali; খ-তে শিরোনাম: নির্বাচিত serif, না পেলে sans fallback; serif font অবশ্যই self-hosted (`public/`) বা আগে থেকে অনুমোদিত domain-এর (D5 ভাঙবে না) |
| B4 | body line-height | computed style | ≥ 1.65 (constitution) |
| B5 | সংখ্যা এক ধরনের | চোখে দেখা + unit test | এক পাতায় বাংলা ও ইংরেজি অঙ্ক মেশানো নেই (যেমন "প্রশ্ন ০৯" বনাম "9") |

## C. পড়ার সুবিধা ও accessibility

| ID | মাপকাঠি | কীভাবে মাপা হবে | PASS |
| --- | --- | --- | --- |
| C1 | রঙ ছাড়াও অর্থ বোঝা যায় | নতুন e2e (এখন ফল পাতায় শুধু "দেননি" লেখা আছে, সঠিক/ভুল label নেই) | "সঠিক"/"ভুল"/"উত্তর দেওয়া হয়নি" লেখা আছে; label সরালে test FAIL করে |
| C2 | লেখার contrast | বিদ্যমান `contrast.test.mjs` | সব text ≥ 4.5:1 (বড় লেখা ≥ 3:1) |
| C3 | Keyboard ও skip link | বিদ্যমান e2e | সবুজ |
| C4 | না-উত্তর দেওয়া প্রশ্নে সতর্কতা | code-এ আছে (`src/exam.js` confirm); নতুন e2e লাগবে | জমার আগে সংখ্যাসহ সতর্কতা দেখায় |

## D. নিরাপত্তা ও খরচ

| ID | মাপকাঠি | কীভাবে মাপা হবে | PASS |
| --- | --- | --- | --- |
| D1 | Answer key আগে browser-এ যায় না | বিদ্যমান rules + e2e | সবুজ |
| D2 | ছাত্র নিজের role/paidUntil/score লিখতে পারে না | rules test | সব negative case denied |
| D3 | Public page-এ read কম | বিদ্যমান মাপ | ≤ 2 Firestore read প্রতি page view |
| D4 | CSP অপরিবর্তিত | `firebase.json` diff | বদল নেই |
| D5 | নতুন বাইরের script/font নেই | network log (e2e) | শুধু `self` ও আগে থেকে অনুমোদিত domain |

## E. Group খ নকশার বিশেষ সারি (খ-এর branch-এর জন্য)

| ID | মাপকাঠি | কীভাবে মাপা হবে | PASS |
| --- | --- | --- | --- |
| E1 | নকশা নমুনা page-এর সাথে মেলে | 360px screenshot: home, article, exam, result | ৪টি পাতা নমুনার কাছাকাছি; owner দেখে হ্যাঁ বলবেন |
| E2 | Positive acceptance | e2e | ফল পাতায় প্রতিটি প্রশ্নের পাশে "সঠিক"/"ভুল" লেখা, শিরোনাম নতুন font-এ, A1 সবুজ |
| E3 | Negative acceptance | e2e + diff | শুধু রঙে অবস্থা বোঝালে নতুন test FAIL; diff-এ `firestore.rules` বা `main` বদলালে কাজ বাতিল |

## ফলাফল লেখার নিয়ম
প্রতিটি run-এ: branch, HEAD SHA, সময় (Asia/Dhaka), প্রতি সারির PASS/FAIL/NOT_RUN, আর label "self-check"।
NOT_RUN থাকলে কেন, আর কে/কখন চালাবে — লেখা থাকবে।
