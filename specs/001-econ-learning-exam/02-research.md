> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: Firebase free plan যাচাই ও donor reuse নথিভুক্ত করা

# Research (self-check, 2026-12-12)

## ১. Firebase Spark (free) plan — official page থেকে পড়া

| বিষয় | Free limit | Source |
| --- | --- | --- |
| Hosting storage | 10 GB | firebase.google.com/pricing; /docs/hosting/usage-quotas-pricing |
| Hosting data transfer | 360 MB/day (pricing page); usage page বলে 10 GB/month free, তারপর অল্প grace period, তারপর site মাসের শেষ পর্যন্ত **disabled** | একই দুই page |
| Free domain | `SITE_ID.web.app` ও `SITE_ID.firebaseapp.com` — Firebase নিজে দেয় | /docs/hosting/default-site |
| Custom domain + SSL | Hosting-এ connect করা free, কিন্তু `.com` বা `.com.bd` domain **কিনতে টাকা লাগে** | pricing page |
| Firestore stored data | 1 GiB | /docs/firestore/pricing |
| Firestore reads | 50,000/day | একই |
| Firestore writes / deletes | 20,000/day করে | একই |
| Firestore egress | 10 GiB/month | একই |
| Free database | প্রতি project-এ **একটি** database | একই |
| Quota reset | প্রায় midnight Pacific time (বাংলাদেশে দুপুর ~২টা) | একই |
| Auth Email/Password, Google sign-in | Spark-এ আছে; 50K MAU পর্যন্ত | pricing page |
| Auth daily active users | 3,000/day (Tier 1) | /docs/auth/limits |
| Account creation | 100/hour প্রতি IP | /docs/auth/limits |
| Password reset email | 150/day; verification email 1,000/day | /docs/auth/limits |
| Email link sign-in | Spark-এ মাত্র 5/day | /docs/auth/limits |
| Phone (SMS OTP) | Spark-এ "Not applicable" (Blaze লাগে) | pricing page |
| Cloud Storage (ছবি/PDF upload) | Spark-এ **নেই** (Sept 2024 পরিবর্তন) | /docs/storage/faqs-storage-changes-announced-sept-2024 |
| Cloud Functions (server code) | Spark-এ **নেই** | pricing page |

### এর মানে কী (design-এ প্রভাব)
1. **Server নেই** → exam-এর নম্বর server-এ গোপনে গোনা যাবে না। তাই answer key আলাদা collection-এ রাখব, যেটা শুধু teacher পড়তে পারবে; exam শেষ হয়ে teacher "Result প্রকাশ" দিলে তখন ছাত্ররা পড়তে পারবে। (Q3)
2. **SMS OTP নেই** → login হবে Google account দিয়ে, বা email+password দিয়ে। (Q1)
3. **ছবি upload নেই** → article-এর graph/ছবি site-এর file হিসেবে deploy হবে, বা Drive/YouTube link। (Q6)
4. **Read budget**: article list-এর জন্য একটি "index document" পড়লেই চলবে, তাই 50K read/day-এ দিনে হাজার হাজার page view সম্ভব। এক exam-এ একজন ছাত্রের ~৩৫ read; ৪৫ জন × ৩৫ ≈ ১,৬০০ read — নিরাপদ।
5. **Hosting transfer**: বাংলা font (~১০০ KB+) cache হবে। প্রথমবার খোলা page ~১৫০ KB ধরলে দিনে ~২,৪০০ নতুন visitor পর্যন্ত নিরাপদ; ১,৫০০ ছাত্রের এলাকায় যথেষ্ট, কিন্তু viral হলে site বন্ধ হতে পারে — এটা ঝুঁকি হিসেবে লেখা থাকল।
6. Limit পেরোলে Spark-এ টাকা কাটে না, কাজ বন্ধ হয়। Blaze-এ গেলে card লাগে — সেটা আলাদা owner approval।

## ২. Portfolio reuse (Hub Ch09)
- **Typography + theme donor**: refat247/dr-fahim-uddin-ahmad `public/styles.css` L11–160 @ 7c8a196 (HEAD মিলেছে) — self-hosted Noto Sans Bengali + Noto Serif Bengali, Ivory theme tokens। Article পড়ার page-এর জন্য উপযুক্ত।
- **Hosting config donor**: একই repo-র `firebase.json` — CSP, nosniff, cache header। Firebase Auth/Firestore লাগবে বলে CSP-তে `connect-src`-এ Google domain যোগ করতে হবে (gap)।
- **Mobile nav / PWA donor**: refat247/-ai-quota-control-pwa — pinned 3438633, এখন HEAD 73eda36 (পরিবর্তন হয়েছে; build-এর সময় আবার মিলিয়ে নিতে হবে)।
- **Gap**: আপনার কোনো repo-তে Firebase Auth + Firestore + login-gated exam নেই। তাই এই অংশ নতুন default (Firebase-এর official pattern) দিয়ে হবে, rules test সহ।

## ৩. Skill-গুলো কোথায় লাগছে
- grill-me (grilling): 01-grill-round-1.md — design tree-র "frontier" প্রশ্ন একসাথে, প্রতিটিতে recommendation।
- spec-kit: 03 constitution, 04 spec (user story P1/P2/P3, Given/When/Then, FR, SC), 08 plan+tasks।
- unslop: UI বানানোর পরে Phase 6-এ। Draft direction 08-এ আছে।
- engineering-knowledge-hub: route, donor, acceptance, PRR gate।
