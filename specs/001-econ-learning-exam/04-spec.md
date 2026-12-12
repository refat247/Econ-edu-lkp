> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: v0.2 — NEEDS CLARIFICATION মিটল (Q2 MCQ only, Q3 teacher release, Q4 paidUntil); Q7 বাস্তব ছাত্র-বণ্টন
> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock) · কারণ: spec-kit feature spec

# Feature Specification: Economics learning site + paid MCQ exam (v1)

**Feature Branch**: `001-econ-learning-exam` · **Created**: 2026-12-12 · **Status**: Draft (grill round 1 pending)
**Input**: Owner: Lakshmipur-এর economics শিক্ষকের জন্য site — public বাংলা article ও দরকারি website/YouTube link; paid ছাত্রদের login করে exam; free hosting (Firebase?); এখন synthetic data দিয়ে build।

## User Scenarios & Testing

### User Story 1 — Paid ছাত্র exam দেয় ও result দেখে (Priority: P1) ← প্রথম vertical slice
Approved ও paid ছাত্র login করে চলমান exam খোলে, timer-এর মধ্যে MCQ উত্তর দিয়ে submit করে; teacher result প্রকাশ করলে নিজের নম্বর, সঠিক উত্তর ও ব্যাখ্যা দেখে।
**Why P1**: টাকা দেওয়া ছাত্রদের মূল মূল্য এটাই; সবচেয়ে ঝুঁকিপূর্ণ অংশ (auth + rules + timer)।
**Independent Test**: emulator-এ synthetic paid ছাত্র দিয়ে exam শুরু → submit → release → score।
**Acceptance**:
1. Given paid ছাত্র ও চলমান exam, When exam খোলে, Then প্রশ্ন দেখে কিন্তু answer key পড়তে পারে না।
2. Given চলমান attempt, When সময়ের মধ্যে submit, Then attempt "submitted" ও আর বদলানো যায় না।
3. Given teacher result প্রকাশ করেছেন, When ছাত্র result খোলে, Then নিজের score + batch গড় দেখে, অন্যের নাম নয়।
4. (negative) Given unpaid/pending ছাত্র, When exam খুলতে চায়, Then "আপনার access চালু নেই" এবং প্রশ্ন পড়া rules-এ denied।
5. (negative) Given সময় শেষ (+60s grace), When submit, Then rules-এ denied।
6. (negative) ছাত্র নিজের score/role/paidUntil লিখতে বা দ্বিতীয় attempt খুলতে পারে না।

### User Story 2 — Public visitor article পড়ে ও link পায় (Priority: P2)
login ছাড়া যে কেউ level/অধ্যায় অনুযায়ী বাংলা article পড়ে, দরকারি YouTube/website link খোলে।
**Acceptance**: 360px-এ article list → article পড়া ≤ 2 Firestore read; draft article public-এ দেখা যায় না (negative); ভাঙা/খালি link দেখায় না।

### User Story 3 — Teacher content, ছাত্র ও টাকার হিসাব চালায় (Priority: P3)
Teacher admin page-এ article/link লেখেন ও publish করেন; নতুন ছাত্র approve করেন; টাকা পেলে payment record ও paidUntil বাড়ান; exam ও প্রশ্ন বানান, result প্রকাশ করেন।
**Acceptance**: non-admin admin page-এর কোনো write করতে পারে না (negative); payment record দিলে paidUntil সঠিক বাড়ে; result প্রকাশে সব attempt-এর score লেখা হয়।

### Edge Cases
- Exam চলাকালীন net চলে গেলে: উত্তর device-এ সাময়িক রাখা, ফিরলে সময় থাকলে submit।
- দুই tab-এ একই exam: একটি attempt doc (ID = examId_uid) তাই দ্বিতীয় attempt হয় না।
- paidUntil exam চলাকালীন পেরোলে: শুরু করা attempt শেষ করা যাবে (rule: startedAt সময়ে paid ছিল)।
- Device-এর ঘড়ি ভুল: সব সময় server time (request.time) দিয়ে।
- Daily quota শেষ: friendly বাংলা error, data হারাবে না।

## Requirements
- **FR-001** public article/link login ছাড়া পড়া যাবে; শুধু status=published।
- **FR-002** login: Q1 অনুযায়ী (default Google + email/password); প্রথম login-এ role=pending।
- **FR-003** শুধু admin role বদলাতে, paidUntil বসাতে, payment লিখতে পারবে।
- **FR-004** exam প্রশ্ন শুধু paid + সেই batch/level-এর ছাত্র, exam-এর সময়ে।
- **FR-005** প্রতি ছাত্র প্রতি exam-এ একটি attempt; submit-এর পর lock।
- **FR-006** answer key result প্রকাশের আগে শুধু admin পড়বে।
- **FR-007** score শুধু admin লিখবে (release action); ছাত্র নিজের attempt পড়বে।
- **FR-008** UI বাংলা, mobile-first, Noto Sans Bengali।
- **FR-009** সব data synthetic যতদিন না owner real data-র approval দেন।
- **FR-010** v1-এ শুধু MCQ (৪ option, একটি সঠিক) [Q2]; result teacher নিজে "প্রকাশ" চাপলে দেখা যাবে [Q3]; access = admin-এর বসানো `paidUntil` তারিখ পর্যন্ত [Q4]।
- **FR-011** শুরুর level/batch: HSC ২য় বর্ষ (১২ paid), HSC ১ম বর্ষ (৩ paid); Honours batch আগে থেকে তৈরি থাকবে, ছাত্র পরে আসবে [Q7]।

### Key Entities
User, Payment, Article, Link, Exam, Question, ExamKey, Attempt, SiteIndex — বিস্তারিত 05-data-model.md।

## Success Criteria
- **SC-001** paid ছাত্র ফোনে login থেকে submit পর্যন্ত ১০ প্রশ্নের exam ২ মিনিটের overhead-এর মধ্যে শেষ করতে পারে।
- **SC-002** rules test suite-এ সব negative case denied (100% of listed cases)।
- **SC-003** একদিনে ১,৫০০ article view + ৪৫ জনের exam ≤ 20% of Spark read quota।
- **SC-004** teacher নতুন article ৫ মিনিটে publish করতে পারেন, কারও সাহায্য ছাড়া।

## Assumptions
- বেশিরভাগ ছাত্রের Android ফোন ও Gmail আছে (Q1-এ Google login গ্রহণ, email/password backup)।
- এখন ১৫ paid ছাত্র: ১২ HSC ২য় বর্ষ + ৩ HSC ১ম বর্ষ; আরও ২০–৩০ জন আসতে পারে (মোট ~৪৫)।
- টাকা bKash/Nagad/cash-এ সরাসরি teacher-কে; site টাকা নেয় না, শুধু হিসাব রাখে।
- এখন কোনো real ছাত্রের তথ্য নয়।
