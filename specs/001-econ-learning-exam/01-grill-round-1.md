> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: Round 1 ফল — ১৩টিতেই owner-এর yes
> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka · কারণ: grill-me round 1 — product সিদ্ধান্ত আপনার কাছে জিজ্ঞেস করা

# Grill-me · Round 1 (১৩টি প্রশ্ন) — CLOSED

**ফল (2026-12-12 23:17 Asia/Dhaka):** owner লিখেছেন "YES -7 ER ANSWER EKHN KAR 15 JON ER 12JON INTER 2ND YEAR AND 3 JON INTER 1ST YEAR-YES GO"। Q1–Q13 সব recommendation গ্রহণ। Q7 উত্তর: বর্তমান ১৫ paid ছাত্র = ১২ জন HSC ২য় বর্ষ + ৩ জন HSC ১ম বর্ষ (Honours-এ এখন কেউ paid নয়)। Round 2 লাগবে না।

নিয়ম (grilling skill): প্রতিটি প্রশ্নে আমার recommendation ➡️ দেওয়া। শুধু "Q1 yes" লিখলে recommendation গ্রহণ হবে। সব একসাথে "সব yes" লিখলেও চলবে; ভিন্ন হলে শুধু সেই নম্বরটা লিখুন। উত্তরের পর Round 2 (যদি লাগে) আসবে।

❓ **Q1 — ছাত্ররা কীভাবে login করবে?**
ক) Google account দিয়ে ("Sign in with Google") — password মনে রাখার ঝামেলা নেই, reset-এর দরকার নেই
খ) Email + password — যাদের Gmail নেই তাদের জন্য; কিন্তু server না থাকায় teacher নিজে কারও password reset করতে পারবেন না, ছাত্রের email-এ link যাবে (দিনে ১৫০টি)
গ) Phone OTP — Spark-এ নেই, Blaze + SMS খরচ লাগে
➡️ ক, আর খ backup হিসেবে চালু রাখা। প্রথম login-এ account "pending" থাকবে, teacher approve করলে ছাত্র হবে।

❓ **Q2 — Exam-এর প্রশ্নের ধরন v1-এ কী?**
ক) শুধু MCQ (৪ option, একটি সঠিক) — automatic নম্বর
খ) MCQ + লিখিত/সৃজনশীল (teacher হাতে নম্বর দেবেন)
➡️ ক। লিখিত প্রশ্ন v2-তে।

❓ **Q3 — Result কখন দেখবে?**
ক) Exam-এর সময় শেষ হলে teacher "Result প্রকাশ" চাপলে — answer key ততক্ষণ গোপন থাকে (free plan-এ নিরাপদ উপায়)
খ) Submit করার সাথে সাথে — free plan-এ এটা করলে key আগেই browser-এ চলে যায়, চালাক ছাত্র উত্তর দেখে ফেলতে পারে; নিরাপদে করতে Blaze + Cloud Functions লাগবে
➡️ ক।

❓ **Q4 — Paid access কীভাবে গোনা হবে?**
ক) প্রতি ছাত্রের "paid until" তারিখ — teacher টাকা পেয়ে তারিখ বাড়াবেন (মাসিক/৩ মাস যাই হোক)
খ) Course/batch ভিত্তিক — একবার ভর্তি হলে batch শেষ পর্যন্ত
➡️ ক। তারিখ পেরোলে exam বন্ধ, কিন্তু পুরনো result দেখা যাবে।

❓ **Q5 — Article ও link কে লিখবেন/যোগ করবেন?**
ক) Teacher নিজে browser-এ admin page থেকে লিখবেন — publish চাপলেই site-এ আসবে
খ) Teacher লেখা পাঠাবেন, আপনি/AI file বানিয়ে deploy করবেন
➡️ ক। লেখা সহজ formatting (heading, bold, list, table) সহ।

❓ **Q6 — Article-এ graph/ছবি কীভাবে?**
ক) ছবি site-এর file হিসেবে রাখা (deploy-এর সময় যোগ হয়) — free plan-এ upload নেই
খ) Google Drive / বাইরের link দিয়ে দেখানো
গ) ছবি একদম নয়, শুধু লেখা (graph পরে)
➡️ ক v1-এ, সাথে YouTube embed চলবে।

❓ **Q7 — ছাত্রদের ভাগ কেমন?**
ক) এক site, দুই level: HSC (১ম/২য় পত্র) আর Honours (১ম–৪র্থ বর্ষ); প্রতিটি article/exam/ছাত্র একটি level ও batch-এ
খ) শুধু একটি level দিয়ে শুরু
➡️ ক। এখনকার ১৫ জন paid ছাত্র কোন level-এর, সেটা জানালে synthetic data সেভাবে বানাব।

❓ **Q8 — ছাত্রের কী কী তথ্য রাখা হবে?**
ক) শুধু নাম, level, batch, Google-এর email; phone/roll/ঠিকানা নয়; টাকার রসিদে transaction ID-র শেষ ৪ সংখ্যা
খ) phone নম্বরও (teacher যোগাযোগের জন্য)
➡️ ক। HSC ছাত্রদের অনেকে ১৮-র নিচে, তাই যত কম তথ্য তত নিরাপদ।

❓ **Q9 — Domain কোনটা?**
ক) Free `নাম.web.app` দিয়ে শুরু
খ) এখনই .com / .com.bd কেনা (টাকা লাগবে, প্রতি বছর renew)
➡️ ক। নামটা আপনারা বাছবেন (যেমন econ-lakshmipur.web.app) — খালি থাকলে পাওয়া যাবে।

❓ **Q10 — Firebase project কার Google account-এ?**
ক) Teacher-এর নিজের account owner, আপনি co-owner
খ) আপনার account owner, teacher admin হিসেবে login করবেন
➡️ ক — data তাঁর ছাত্রদের, মালিকানাও তাঁর থাকা ভালো। (এখন synthetic build-এ কোনো project লাগবে না; Firebase Emulator-এ local চলবে।)

❓ **Q11 — Result-এ ranking দেখানো হবে?**
ক) ছাত্র নিজের নম্বর + batch-এর গড় দেখবে; অন্যের নাম নয়
খ) পুরো merit list নামসহ
➡️ ক। Teacher নিজে admin page-এ পুরো list দেখবেন।

❓ **Q12 — ভাষা?**
ক) শুধু বাংলা UI (economics-এর English term বন্ধনীতে)
খ) বাংলা + English toggle
➡️ ক।

❓ **Q13 — Code কোথায় থাকবে?**
ক) আপনার GitHub-এ নতুন private repo `econ-edu-lkp` (plan approve করার পর, আপনার yes নিয়ে তৈরি)
খ) অন্য নাম / teacher-এর GitHub
➡️ ক।
