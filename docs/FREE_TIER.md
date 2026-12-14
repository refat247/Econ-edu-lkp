<!-- Writer: Claude · claude-opus-5-5 · 2026-12-14 17:40 Asia/Dhaka · Reason: owner approved plan to stay on Firebase Spark (free) -->
# Free tier (Spark) এ থাকার নিয়ম

Firestore free quota (সূত্র: https://firebase.google.com/docs/firestore/quotas, 2026-12-14 এ দেখা):
দিনে 50,000 read, 20,000 write, 20,000 delete, মোট 1 GiB data। Spark-এ billing নেই, তাই বিল আসে না,
কিন্তু quota শেষ হলে reset পর্যন্ত request চলবে না বলে ধরে নিন।

## পরীক্ষার দিনের নিয়ম
- **Quota reset হয় Pacific মধ্যরাতে** = ঢাকা সময় **দুপুর ২টা** (নভেম্বর–মার্চ) বা **দুপুর ১টা** (মার্চ–নভেম্বর, US daylight saving)।
  এই সময়ের আশেপাশে পরীক্ষা রাখবেন না।
- বড় পরীক্ষার দিনে Firebase console → Firestore → **Usage** tab দেখে নিন।
- মোটামুটি হিসাব (অনুমান): একজন ছাত্র একটা পরীক্ষায় ~৩০–৪০ write; ৫০ প্রশ্নের পরীক্ষায় page খোলা + result দেখা মিলিয়ে ~১০০+ read।
  তাই দিনে ~৪০০–৫০০ ছাত্র-পরীক্ষা পর্যন্ত নিরাপদ।

## Code-এ যা করা আছে
- শেষ ২ মিনিটে উত্তর ~700 ms পরে save হয় (`LAST_SAVE_DELAY_MS`), যাতে দ্রুত কয়েকবার বদলানো একটা write হয়।
  উত্তর phone-এর localStorage-এও থাকে।
- Auto-submit fail হলে 3, 6, 12, 24, 48 s পরে আবার চেষ্টা (সর্বোচ্চ ৫ বার), deadline + 60 s grace-এর পরে আর নয়
  (`submitRetryDelay`)।

## পরে দরকার হলে
- ছাত্র অনেক বাড়লে প্রশ্নগুলো একটা document-এ রাখলে read অনেক কমবে (বড় বদল, এখন করা হয়নি)।
