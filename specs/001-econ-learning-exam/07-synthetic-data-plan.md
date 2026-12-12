> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:26 Asia/Dhaka · কারণ: P1 build-এ Honours fixture paid রাখা হলো (batch আলাদা থাকার test অর্থবহ করতে)
> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: v0.2 — Q7 অনুযায়ী batch ও paid বণ্টন
> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:06 Asia/Dhaka (corrected clock) · কারণ: synthetic data plan (কোনো real ছাত্রের তথ্য নয়)

# Synthetic data plan v0.2

কোথায় চলবে: **Firebase Local Emulator Suite**, project id `demo-econ-lkp` (`demo-` prefix মানে কোনো আসল Firebase project বা Google account লাগে না, internet-এ কিছু যায় না)। Seed script একবারে সব data বসাবে, আবার চালালে একই data (fixed seed)।

| Data | সংখ্যা | কেমন |
|---|---|---|
| Admin | 1 | `শিক্ষক (নমুনা)`, teacher@example.test |
| Batches | 4 | hsc-y2-2027 (HSC ২য় বর্ষ), hsc-y1-2028 (HSC ১ম বর্ষ), hons-y1-2026, hons-y3-2026 |
| Students | 24 | `শিক্ষার্থী ০১`…`২৪`, student01@example.test…; 15 paid চলতি (12 hsc-y2-2027 + 3 hsc-y1-2028 — আসল বণ্টনের মতো), 4 pending, 3 মেয়াদ শেষ (hsc-y2), 2 Honours (hons-y1, paid — অন্য batch negative test; আসলে Honours-এ এখনো কেউ paid নয়, তাই এটি শুধু test-এর জন্য) |
| Payments | ~30 | bkash/nagad/cash, refLast4 = random 4 digit, টাকা 300–800 (নমুনা অঙ্ক, আসল fee নয়) |
| Articles | 12 | HSC: চাহিদা ও যোগান, স্থিতিস্থাপকতা, উৎপাদন; Honours: ভোক্তার আচরণ, বাজার কাঠামো, জাতীয় আয় — প্রতিটির শিরোনামে "[নমুনা]"; 2টি draft (negative test) |
| Links | 15 | url শুধু `https://example.com/...` ও YouTube placeholder; 2টি draft |
| Exams | 4 | ১টি আসছে (ভবিষ্যৎ), ১টি চলমান, ১টি শেষ কিন্তু result অপ্রকাশিত, ১টি released |
| Questions | 40 | প্রতি exam 10 MCQ, বাংলা; ভুল হলে ক্ষতি নেই কারণ synthetic, তবু শিক্ষক পরে মূল প্রশ্ন দেবেন |
| Attempts | ~25 | released exam-এ নানা score; একটি time-out attempt |

## Negative test fixtures (rules test-এ ব্যবহার)
pending ছাত্র exam পড়তে চায় · মেয়াদোত্তীর্ণ ছাত্র নতুন attempt · অন্য batch-এর ছাত্র · ছাত্র নিজের score লেখে · ছাত্র role=admin বসায় · দ্বিতীয় attempt · সময় শেষে submit · result-এর আগে examKeys পড়া · অন্যের attempt/payment পড়া · draft article public পড়া।

## নিষেধ
কোনো আসল নাম, phone, email, bKash নম্বর, college-এর নাম/logo নয়। Real data আনার আগে আলাদা owner approval (L2)।
