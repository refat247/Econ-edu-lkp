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
