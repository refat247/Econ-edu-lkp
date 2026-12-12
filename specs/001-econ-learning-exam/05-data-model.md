> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: v0.2 — schema গ্রহণ; batch উদাহরণ Q7 অনুযায়ী
> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock) · কারণ: Firestore data schema v0.1 (Q1–Q13-এর recommendation ধরে; উত্তর বদলালে schema বদলাবে)

# Data model v0.2 (Cloud Firestore, single free database)

চিহ্ন: 🔓 public পড়া · 👤 নিজে পড়া · 🛡️ শুধু admin লেখা · ⏱ server time (`request.time`)

## 1. `users/{uid}` — প্রতি login করা মানুষ
| Field | Type | কে লেখে | নোট |
|---|---|---|---|
| displayName | string | ছাত্র (create-এ) / admin | Google থেকে |
| email | string | create-এ | login email |
| role | `pending` \| `student` \| `admin` | create-এ শুধু `pending`; পরে 🛡️ | |
| level | `hsc` \| `honours` | 🛡️ | Q7 |
| year | int (hsc: 1–2, honours: 1–4) | 🛡️ | |
| batchId | string → `batches/{id}` | 🛡️ | |
| paidUntil | timestamp \| null | 🛡️ | Q4; null = unpaid |
| createdAt | timestamp ⏱ | create | |
| approvedAt, approvedBy | timestamp, uid | 🛡️ | |
পড়া: 👤 নিজেরটা, admin সবারটা। phone/roll/ঠিকানা নেই (Q8)।

## 2. `batches/{batchId}` — যেমন `hsc-y2-2027`
name_bn, level, year, active(bool). 🔓 না; logged-in পড়া, 🛡️ লেখা।

## 3. `payments/{paymentId}` — হাতে লেখা টাকার হিসাব
| Field | Type | নোট |
|---|---|---|
| uid | string | কোন ছাত্র |
| amountBDT | int | |
| method | `bkash` \| `nagad` \| `cash` \| `other` | |
| refLast4 | string(≤4) | transaction ID-র শেষ ৪ সংখ্যা মাত্র |
| paidOn | timestamp | |
| coversFrom, coversTo | timestamp | এই টাকায় কোন সময় |
| note_bn | string | |
| recordedBy, createdAt | uid, ⏱ | |
🛡️ লেখা; ছাত্র 👤 নিজের payment পড়তে পারে। Payment লেখার সময় admin page একই batch write-এ `users.paidUntil = coversTo` বসায়।

## 4. `articles/{articleId}`
slug, title_bn, summary_bn, body_md (≤ ~200 KB; Firestore doc limit 1 MiB), level (`hsc`|`honours`|`all`), chapterTags[], coverImage (hosting path, Q6), readingMinutes, status (`draft`|`published`), publishedAt, updatedAt, authorUid.
🔓 পড়া শুধু `status == published`; 🛡️ লেখা।

## 5. `links/{linkId}`
title_bn, url (https only), kind (`youtube`|`website`|`pdf`), level, chapterTags[], note_bn, status, createdAt. 🔓 published; 🛡️ লেখা।

## 6. `siteIndex/{name}` — read বাঁচানোর index document
`siteIndex/articles` → items: [{id, slug, title_bn, summary_bn, level, chapterTags, publishedAt}]
`siteIndex/links` → items: [...]
Admin publish/unpublish করলে admin page নিজেই এটা আবার লেখে। 🔓 পড়া; 🛡️ লেখা। List page = 1 read।

## 7. `exams/{examId}`
title_bn, level, year, batchIds[], chapterTags[], startAt, endAt, durationMin, questionCount, marksPerQuestion, negativeMark (0 default), shuffle(bool), status (`draft`|`scheduled`|`released`), resultsReleasedAt, stats {avg, count} (release-এ admin লেখে), createdBy.
পড়া: logged-in student যার batch মেলে (তালিকা দেখতে, paid না হলেও "access চালু নেই" দেখাতে); 🛡️ লেখা।

### 7a. `exams/{examId}/questions/{qId}`
order, stem_bn, options_bn[4], imagePath?, marks. **সঠিক উত্তর এখানে নেই।**
পড়া: paid + batch মেলে + exam `startAt ≤ now`, অথবা result প্রকাশিত; 🛡️ লেখা।

## 8. `examKeys/{examId}` — answer key
answers {qId: 0–3}, explanations_bn {qId: string}.
পড়া: admin সবসময়; ছাত্র শুধু `exams/{examId}.status == released` হলে এবং তার attempt আছে। 🛡️ লেখা।

## 9. `attempts/{examId}_{uid}` — এক ছাত্র এক exam এক attempt
| Field | কে লেখে | নোট |
|---|---|---|
| examId, uid | ছাত্র create | ID-র সাথে মিলতে হবে |
| startedAt | create, `== request.time` | |
| status | `in_progress` → `submitted` | একবারই |
| answers {qId: 0–3} | ছাত্র (in_progress থাকাকালীন) | |
| submittedAt | submit-এ `== request.time` | ≤ min(startedAt+durationMin, endAt) + 60s |
| score, correctCount, gradedAt | 🛡️ release-এ | ছাত্র লিখতে পারে না |
পড়া: 👤 নিজের; admin সবার।

## Read/write হিসাব (একদিন, recommendation ধরে)
- Public: list 1 read + article 1 read → ১,৫০০ view ≈ ৩,০০০ read
- Exam: ৪৫ ছাত্র × (1 exam + 30 প্রশ্ন + 1 user + 1 attempt + 1 key পরে) ≈ ১,৬০০ read; write ≈ ৪৫ × (create + ~৫ autosave + submit) ≈ ৩২০
- মোট < 10% of 50K reads, < 2% of 20K writes।

## Indexes
attempts: (examId ASC) admin release-এর জন্য — single-field, auto।
