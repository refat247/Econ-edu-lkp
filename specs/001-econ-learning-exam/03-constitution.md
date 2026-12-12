> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: v0.2 freeze
> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock) · কারণ: spec-kit constitution (project-এর স্থায়ী নিয়ম)

# ECON-EDU-LKP Constitution v0.2 (ratified)

## Core Principles
1. **Free-tier first** — সব কিছু Firebase Spark plan-এ চলবে। Blaze, paid domain, paid service শুধু owner-এর আলাদা yes-এ।
2. **Server ছাড়া নিরাপত্তা = Security Rules** — Spark-এ Cloud Functions নেই, তাই প্রতিটি permission Firestore rules-এ লেখা ও emulator test-এ প্রমাণিত হতে হবে। Client-side check কখনো নিরাপত্তা নয়।
3. **Least data** — ছাত্রদের (অনেকে ১৮-র নিচে) শুধু প্রয়োজনীয় তথ্য। কোনো আসল নাম/phone synthetic phase-এ নয়।
4. **Rules test-first** — প্রতিটি collection-এ positive + negative rules test লিখে তারপর UI।
5. **Mobile + বাংলা first** — 360px Android screen-এ সব কাজ, Noto Sans Bengali, body line-height ≥ 1.65।
6. **Simplicity** — static HTML/CSS/vanilla JS + Firebase modular SDK; framework শুধু প্রমাণিত প্রয়োজনে।

## Constraints
- Read budget: সাধারণ visitor-এর page-এ ≤ 2 Firestore read (index document pattern)।
- Exam answer key result প্রকাশের আগে কোনো ছাত্রের browser-এ যাবে না।
- Student কখনো নিজের role, paidUntil, score লিখতে পারবে না।

## Workflow & Gates
- KOS Kernel L1 এখন; real data / Firebase project / deploy = L2, আলাদা approval।
- প্রতি phase: self-check label, rules test + Playwright smoke; release-এর আগে PRR ও non-author review।
- কোনো merge/deploy/publish/payment/teacher-কে message owner-এর yes ছাড়া নয়।

**Version**: 0.1 | **Ratified**: pending owner | **Last Amended**: 2026-12-12
