> Writer: Claude · model claude-opus-5-5 · 2026-12-14 03:40 Asia/Dhaka · কারণ: owner-এর "হ্যাঁ" (2026-12-14 03:38) — project কোন ধাপে আছে ও প্রতি ধাপে ঢোকা/বের হওয়ার শর্ত লেখা

# LIFECYCLE — ECON-EDU-LKP (DRAFT v0.1, owner review বাকি)

**Status:** DRAFT। ধাপের নাম `specs/001-econ-learning-exam/08-plan-and-tasks.md`-এর P0–P7-এর সাথে মেলানো।
**এখন কোথায়:** Build (P6-এর পরের polish) — group ক `main` `cc8cfc3`-এ PASS (self-check); group খ নকশা শুধু নমুনা, code-এ নয়।

## ধাপগুলো

| # | ধাপ | Plan phase | ঢোকার শর্ত | বের হওয়ার শর্ত (প্রমাণ) | অবস্থা |
| --- | --- | --- | --- | --- | --- |
| 1 | Spec | P0 | Owner-এর brief | Spec v0.2 freeze, owner-এর "plan approved" | DONE (2026-12-12) |
| 2 | Plan | P0 | Spec freeze | Constitution + plan + task list approve | DONE (2026-12-12) |
| 3 | Build | P1–P5 | Plan approve, feature branch | প্রতি phase-এর acceptance test pass (self-check) | DONE P1–P5 |
| 4 | Review | P6 | Build সবুজ | অন্য AI-র non-author review, finding বন্ধ বা owner-এর গ্রহণ | DONE (Gemini ২ দফা) |
| 5 | Polish | group ক, খ | Review শেষ | ক: test সবুজ, push; খ: Rubric freeze → code → Rubric PASS | ক DONE, খ WAITING |
| 6 | Readiness (PRR) | P6→P7 | Polish শেষ | `QUALITY_RUBRIC.md`-এর সব সারি PASS; HOLD/GO সুপারিশ | NOT_STARTED |
| 7 | Launch | P7 (L2) | Owner ও শিক্ষকের আলাদা "হ্যাঁ" | শিক্ষকের account-এ Firebase project, deploy, real phone test | NOT_STARTED |
| 8 | Operate | P7 পরে | Launch | ছাত্র ভর্তি, quota (50K read/20K write দিনে) নজরে রাখা | NOT_STARTED |

## প্রতি ধাপের সাধারণ নিয়ম
- নতুন ধাপ শুরুর আগে: baseline SHA, K3.3 gate, ১টি positive + ১টি negative acceptance freeze।
- কাজ হয় feature branch-এ; `main`-এ যায় শুধু owner-এর "হ্যাঁ"-তে।
- ধাপ শেষে: test ফল + SHA + কী বাকি — tracker-এ লেখা ও আবার পড়ে মেলানো।
- Launch (ধাপ ৭) L2: আসল data, deploy, Google account — প্রতিটি আলাদা approval; synthetic phase-এ কখনো নয়।

## Group খ-এর জন্য এখনকার ক্রম
1. `docs/QUALITY_RUBRIC.md` owner freeze করবেন।
2. তারপর নতুন branch-এ খ নকশা code-এ।
3. Rubric-এর প্রতিটি সারি চালিয়ে PASS/FAIL দেখানো (self-check)।
4. Owner-এর "হ্যাঁ" পেলে push/merge।

## খোলা সিদ্ধান্ত
- P7 admin: এখন owner-এর নিজের Gmail, নাকি শিক্ষকের Gmail পাওয়া পর্যন্ত অপেক্ষা।
- Google popup/redirect login আসল ফোনে এখনো পরীক্ষা হয়নি (sandbox-এ বন্ধ) — P7-এ।
